<?php
require_once __DIR__ . '/../../config/database.php';

class ProductImportController
{
    private $db;
    public function __construct() { $this->db = (new Database())->connect(); }
    private function reply($code, $data) { http_response_code($code); echo json_encode($data); }
    private function rows($matrix) {
        $headers = array_map(fn($v) => strtolower(trim((string)$v)), array_shift($matrix) ?? []);
        if (!in_array('product_name', $headers, true) || !in_array('sku', $headers, true)) throw new Exception('Headers product_name and sku are required.');
        $rows = [];
        foreach ($matrix as $line) {
            $row = [];
            foreach ($headers as $i => $key) $row[$key] = trim((string)($line[$i] ?? ''));
            if (!array_filter($row, fn($v) => $v !== '')) continue;
            $rows[] = $row;
        }
        if (!$rows || count($rows) > 500) throw new Exception('Provide 1 to 500 product rows.');
        return $rows;
    }
    public function preview() {
        try {
            $f = $_FILES['file'] ?? null;
            if (!$f || $f['error'] !== UPLOAD_ERR_OK || $f['size'] > 5*1024*1024) throw new Exception('Upload a CSV or XLSX file up to 5 MB.');
            $ext = strtolower(pathinfo($f['name'], PATHINFO_EXTENSION));
            $matrix = [];
            if ($ext === 'csv') {
                $h = fopen($f['tmp_name'], 'r');
                while (($line = fgetcsv($h, 0, ',', '"', '')) !== false) {
                    if (!$matrix && isset($line[0])) $line[0] = preg_replace('/^\xEF\xBB\xBF/', '', $line[0]);
                    $matrix[] = $line;
                    if (count($matrix) > 1000) throw new Exception('Too many rows.');
                }
                fclose($h);
            } elseif ($ext === 'xlsx') {
                if (!class_exists('ZipArchive') || !class_exists('DOMDocument')) throw new Exception('Excel requires PHP zip and DOM extensions.');
                $z = new ZipArchive();
                if ($z->open($f['tmp_name']) !== true) throw new Exception('Invalid Excel file.');
                $read = function($name) use ($z) {
                    $stat = $z->statName($name);
                    if (!$stat) return null;
                    if ($stat['size'] > 8*1024*1024) throw new Exception('Worksheet too large.');
                    return $z->getFromName($name);
                };
                $parse = function($xml) {
                    $doc = new DOMDocument();
                    if (!$xml || !@$doc->loadXML($xml, LIBXML_NONET)) throw new Exception('Invalid worksheet XML.');
                    return $doc;
                };
                $shared = []; $xml = $read('xl/sharedStrings.xml');
                if ($xml) foreach ($parse($xml)->getElementsByTagName('si') as $si) $shared[] = $si->textContent;
                $sheet = $parse($read('xl/worksheets/sheet1.xml')); $z->close();
                foreach ($sheet->getElementsByTagName('row') as $r) {
                    $line = [];
                    foreach ($r->getElementsByTagName('c') as $c) {
                        if (!preg_match('/^([A-Z]+)[0-9]+$/', $c->getAttribute('r'), $m)) continue;
                        $col = 0; foreach (str_split($m[1]) as $ch) $col = $col*26 + ord($ch)-64;
                        if ($col > 100) throw new Exception('Too many columns.');
                        $v = $c->getElementsByTagName('v')->item(0); $value = $v ? $v->textContent : '';
                        if ($c->getAttribute('t') === 's') $value = $shared[(int)$value] ?? '';
                        if ($c->getAttribute('t') === 'inlineStr') $value = $c->textContent;
                        $line[$col-1] = $value;
                    }
                    if ($line) { $matrix[] = array_replace(array_fill(0, max(array_keys($line))+1, ''), $line); }
                    if (count($matrix) > 1000) throw new Exception('Too many rows.');
                }
            } else throw new Exception('Only .csv and .xlsx are supported.');
            $this->reply(200, ['success'=>true, 'rows'=>$this->rows($matrix)]);
        } catch (Throwable $e) { $this->reply(422, ['success'=>false, 'message'=>$e->getMessage()]); }
    }
    public function save($businessId, $userId) {
        try {
            $data = json_decode(file_get_contents('php://input'), true);
            $rows = $data['rows'] ?? null;
            if (!is_array($rows) || count($rows)<1 || count($rows)>500) throw new Exception('Provide 1 to 500 rows.');
            $this->db->beginTransaction();
            $product = $this->db->prepare('INSERT INTO products (business_id,product_name,sku,category,cost_price,selling_price) VALUES (?,?,?,?,?,?)');
            $stock = $this->db->prepare('INSERT INTO stock (business_id,product_id,quantity,reorder_level) VALUES (?,?,?,?)');
            $movement = $this->db->prepare("INSERT INTO stock_movements (business_id,product_id,movement_type,quantity,reference,created_by) VALUES (?,?,'IN',?,'Opening stock',?)");
            foreach ($rows as $i=>$r) {
                $n = $i+1;
                if (!is_array($r)) throw new Exception("Invalid row $n.");
                $name = trim((string)($r['product_name'] ?? '')); $sku = trim((string)($r['sku'] ?? '')); $cat = trim((string)($r['category'] ?? ''));
                if ($name === '' || $sku === '' || strlen($name)>150 || strlen($sku)>64 || strlen($cat)>100) throw new Exception("Invalid name, SKU or category at row $n.");
                $cost = $r['cost_price'] ?? ''; $price = $r['selling_price'] ?? '';
                $qty = $r['opening_stock'] ?? ''; $level = $r['reorder_level'] ?? '';
                $cost = $cost === '' ? 0 : $cost; $price = $price === '' ? 0 : $price;
                $qty = $qty === '' ? 0 : $qty; $level = $level === '' ? 0 : $level;
                foreach ([$cost,$price] as $v) if (!is_numeric($v) || $v<0 || $v>9999999999.99) throw new Exception("Invalid price at row $n.");
                foreach ([$qty,$level] as $v) if (filter_var($v,FILTER_VALIDATE_INT) === false || (int)$v<0) throw new Exception("Invalid stock or reorder level at row $n.");
                try { $product->execute([$businessId,$name,$sku,$cat === '' ? null : $cat,$cost,$price]); }
                catch (PDOException $e) { if ($e->getCode() === '23000') throw new Exception("Duplicate SKU at row $n: $sku"); throw $e; }
                $id = (int)$this->db->lastInsertId();
                $stock->execute([$businessId,$id,(int)$qty,(int)$level]);
                if ((int)$qty>0) $movement->execute([$businessId,$id,(int)$qty,$userId]);
            }
            $this->db->commit(); $this->reply(201,['success'=>true,'count'=>count($rows)]);
        } catch (Throwable $e) {
            if ($this->db->inTransaction()) $this->db->rollBack();
            $this->reply(422,['success'=>false,'message'=>$e instanceof PDOException ? 'Import failed; no products were added.' : $e->getMessage()]);
        }
    }
}
