# Base image intentionally uses "base" (not python) because the tooling is
# managed by pixi, not system packages. Adapted from lsetiawan/project-template
# without the extra coding-agent CLIs: this Codespace uses GitHub Copilot only.
FROM mcr.microsoft.com/devcontainers/base:ubuntu-24.04

# Use bash for RUN so pipefail is supported.
SHELL ["/bin/bash", "-o", "pipefail", "-c"]

# Keep in step with the pixi that writes pixi.lock: an older pixi can report
# the lock file as out of date and fail `pixi install --locked`.
ARG PIXI_VERSION=v0.85.0
ARG PIXI_SHA256_X86_64=e3c34f16cb634d5f20ffd4aa60a2844b3cacbdb16b0566c2dfe1d89619f13cab
ARG PIXI_SHA256_AARCH64=053b714663e5721d1362290279d66df98d3389f07cc4bb2782a9afa5a94d7ab3

# curl, git, tar, and ca-certificates are provided by the devcontainers
# base image, so no apt install step is needed.

# Install pixi, verifying the download against the pinned SHA256 above.
RUN set -eu \
    && ARCH="$(uname -m)" \
    && case "${ARCH}" in \
        x86_64) PIXI_ARCH="x86_64"; PIXI_SHA256="${PIXI_SHA256_X86_64}" ;; \
        aarch64|arm64) PIXI_ARCH="aarch64"; PIXI_SHA256="${PIXI_SHA256_AARCH64}" ;; \
        *) echo "Unsupported architecture: ${ARCH}" >&2; exit 1 ;; \
       esac \
    && PIXI_ASSET="pixi-${PIXI_ARCH}-unknown-linux-musl.tar.gz" \
    && PIXI_BASE_URL="https://github.com/prefix-dev/pixi/releases/download/${PIXI_VERSION}" \
    && curl -fsSL --compressed -o /tmp/pixi.tar.gz "${PIXI_BASE_URL}/${PIXI_ASSET}" \
    && echo "${PIXI_SHA256}  /tmp/pixi.tar.gz" | sha256sum -c - \
    && tar -xzf /tmp/pixi.tar.gz -C /tmp pixi \
    && install -m 0755 /tmp/pixi /usr/local/bin/pixi \
    && rm -f /tmp/pixi /tmp/pixi.tar.gz

ENV SHELL=/bin/bash \
    PATH=/home/vscode/.local/bin:${PATH}

USER vscode

RUN echo 'eval "$(pixi completion -s bash)"' >> /home/vscode/.bashrc
