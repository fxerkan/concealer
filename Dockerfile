# concealer web UI for a home server (Unraid, CasaOS, ...). The vault lives in the /vault volume.
# First run: open the web page and choose a master password (or: docker exec -it <container> concealer init).
FROM python:3.13-slim
ARG TARGETARCH
ARG SOPS_VERSION=3.13.3
RUN apt-get update && apt-get install -y --no-install-recommends age expect curl ca-certificates \
 && base=https://github.com/getsops/sops/releases/download/v${SOPS_VERSION} \
 && f=sops-v${SOPS_VERSION}.linux.${TARGETARCH} \
 && curl -fsSLO $base/$f && curl -fsSL $base/sops-v${SOPS_VERSION}.checksums.txt | grep " $f\$" | sha256sum -c - \
 && install -m 755 $f /usr/local/bin/sops && rm $f \
 && apt-get purge -y curl && apt-get autoremove -y && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY concealer webui.html ./
RUN chmod 755 concealer && ln -s /app/concealer /usr/local/bin/concealer && ln -s /app/concealer /usr/local/bin/cer
ENV CONCEALER_HOME=/vault CONCEALER_NO_OPEN=1 CONCEALER_WEB_SETUP=1 PYTHONUNBUFFERED=1
VOLUME /vault
EXPOSE 8788
# LAN gateway on 8788 (private-network clients only) in front of the loopback web UI on 8787.
CMD ["concealer", "lan", "8788", "8787"]
