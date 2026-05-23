# ============================================================================
# HubEats Back-office — Image Docker production
# ============================================================================
# Build multi-stage :
#   1. builder  : node 20-alpine → npm ci + vite build
#   2. runtime  : nginx 1.27-alpine → sert dist/ avec config SPA durcie
#
# Vite injecte les VITE_* au BUILD (pas au runtime), donc on passe les URLs
# via --build-arg. Pour changer d'environnement, il faut REBUILD l'image.
# ============================================================================


# ---------- Stage 1 : build ----------
FROM node:20-alpine AS builder

WORKDIR /app

# Dépendances en couche séparée pour profiter du cache Docker
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund

# Sources
COPY . .

# Vars d'env injectées au build (Vite remplace import.meta.env.* à ce moment)
ARG VITE_API_BASE
ARG VITE_WS_BASE
ENV VITE_API_BASE=${VITE_API_BASE}
ENV VITE_WS_BASE=${VITE_WS_BASE}

# Fail-fast si les vars ne sont pas passées
RUN test -n "$VITE_API_BASE" || (echo "ERROR: --build-arg VITE_API_BASE manquant" && exit 1)
RUN test -n "$VITE_WS_BASE"  || (echo "ERROR: --build-arg VITE_WS_BASE manquant" && exit 1)

# Build production (tsc -b puis vite build)
RUN npm run build


# ---------- Stage 2 : runtime ----------
FROM nginx:1.27-alpine AS runtime

# Suppression du contenu par défaut
RUN rm -rf /usr/share/nginx/html/*

# Config nginx SPA durcie
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Artefacts buildés
COPY --from=builder /app/dist /usr/share/nginx/html

# Healthcheck léger : nginx doit servir / avec un 200
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ > /dev/null || exit 1

EXPOSE 80

# nginx tourne déjà en non-root via l'utilisateur "nginx" interne pour
# les workers ; le master a besoin de root pour bind sur 80.
CMD ["nginx", "-g", "daemon off;"]
