"""Settings from environment variables or wiki.config.local.json (git-ignored). See scripts/config.mjs for the keys."""
import json, os

try:
    _local = json.load(open('wiki.config.local.json', encoding='utf8'))
except OSError:
    _local = {}


def setting(key, required=True):
    v = os.environ.get(key) or _local.get(key)
    if not v and required:
        raise SystemExit(f'{key} is not set. Set the environment variable or add it to wiki.config.local.json (see README_LOCAL.md).')
    return v
