#!/usr/bin/env python3
"""Install a studio login on the Ubuntu host. Read its two env entries from stdin."""
import grp
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import NamedTemporaryFile

directory = Path("/etc/product-image-workbench")
env_file = directory / ".env.product"


def write_private(path, content, mode, gid):
    with NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        try:
            temp.write(content)
            temp.flush()
            os.fchown(temp.fileno(), 0, gid)
            os.fchmod(temp.fileno(), mode)
            os.fsync(temp.fileno())
            os.replace(temp.name, path)
        finally:
            Path(temp.name).unlink(missing_ok=True)


def main():
    if os.geteuid() != 0:
        sys.exit("Run on the production host as root.")
    fields = dict(line.rstrip("\r\n").split("=", 1) for line in sys.stdin if line.strip())
    if set(fields) != {"WORKBENCH_USER", "WORKBENCH_PASSWORD"}:
        sys.exit("Provide only WORKBENCH_USER and WORKBENCH_PASSWORD.")
    name, password = fields["WORKBENCH_USER"], fields["WORKBENCH_PASSWORD"]
    # A URL-safe generated credential can be read unchanged by systemd and HTTP Basic.
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", name) or not re.fullmatch(r"[A-Za-z0-9_-]{32,}", password):
        sys.exit("Use an ASCII username and a generated URL-safe password of at least 32 characters.")
    original = env_file.read_bytes()
    keep = [line for line in original.splitlines(keepends=True)
            if not re.match(rb"^\s*(WORKBENCH_USER|WORKBENCH_PASSWORD)\s*=", line)]
    merged = b"".join(keep).rstrip(b"\r\n") + b"\n"
    for key, value in fields.items():
        merged += f"{key}={value}\n".encode("ascii")
    hashed = subprocess.run(["openssl", "passwd", "-6", "-stdin"], input=password + "\n",
                            text=True, capture_output=True, check=True).stdout.strip()
    if not hashed.startswith("$6$"):
        sys.exit("Could not create the Nginx password hash.")
    # Only root can read the full application environment. Nginx reads a separate hash.
    gid = grp.getgrnam("www-data").gr_gid
    write_private(Path("/etc/nginx/product-image-workbench.htpasswd"),
                  f"{name}:{hashed}\n".encode("ascii"), 0o640, gid)
    write_private(env_file, merged, 0o600, 0)


if __name__ == "__main__":
    main()
