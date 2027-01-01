"""Compatibility adapter for older NEXORA assistant imports.

The active HTTP service uses ``app.nexora_provider`` directly. This module
keeps the former assistant helper names available without carrying the
obsolete, duplicated FastAPI router implementation.
"""

from .nexora_provider import ProviderError, answer_question


class AssistantConfigurationError(Exception):
    """Raised when the NVIDIA provider is not configured."""


class AssistantProviderError(Exception):
    """Raised when the NVIDIA provider cannot return an answer."""


def answer_with_nvidia(question: str, business_context: dict) -> str:
    try:
        return answer_question(question, business_context)
    except ProviderError as exc:
        if "not configured" in str(exc).lower():
            raise AssistantConfigurationError(str(exc)) from exc
        raise AssistantProviderError(str(exc)) from exc
