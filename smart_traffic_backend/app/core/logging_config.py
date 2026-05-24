"""Logging configuration helpers for the application."""

import logging

from app.core.config import settings


class SmartTrafficFormatter(logging.Formatter):
    """Custom log formatter with aligned timestamps and levels."""

    default_msec_format = "%s.%03d"

    def format(self, record: logging.LogRecord) -> str:
        """Format a single log record."""
        base_message = super().format(record)
        return f"[{record.name}] {base_message}"


def setup_logging() -> None:
    """Configure application-wide logging."""
    root_logger = logging.getLogger()
    log_level = getattr(logging, settings.log_level.upper(), logging.DEBUG)

    if root_logger.handlers:
        for handler in list(root_logger.handlers):
            root_logger.removeHandler(handler)

    handler = logging.StreamHandler()
    formatter = SmartTrafficFormatter(
        fmt="%(asctime)s | %(levelname)-8s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )
    handler.setFormatter(formatter)

    root_logger.setLevel(log_level)
    root_logger.addHandler(handler)

    for noisy_logger_name in ("uvicorn", "uvicorn.error", "uvicorn.access"):
        logging.getLogger(noisy_logger_name).setLevel(log_level)


def get_logger(name: str) -> logging.Logger:
    """Return a named logger instance."""
    return logging.getLogger(name)
