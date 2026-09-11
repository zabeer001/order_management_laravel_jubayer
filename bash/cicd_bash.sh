#!/usr/bin/env bash

set -Eeuo pipefail

# Laravel deployment helper for the local and production Docker containers.
#
# Usage:
#   ./bash/cicd_bash.sh local "commit message"
#   ./bash/cicd_bash.sh production

MODE="${1:-local}"
MODE_ARGUMENT="${2:-}"
PULL_LATEST=""
COMMIT_MESSAGE=""
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT_PROJECT_DIR="$(cd -- "${SCRIPT_DIR}/.." && pwd)"
HOSTINGER_PROJECT_DIR="${HOSTINGER_PROJECT_DIR:-/var/www/order-management-laravel.officexyztest.sbs}"
LOCAL_CONTAINER="${LOCAL_CONTAINER:-order_management_laravel}"
PRODUCTION_CONTAINER="${PRODUCTION_CONTAINER:-order_management_rycto_laravel}"

case "${MODE}" in
    local)
        COMMIT_MESSAGE="${MODE_ARGUMENT}"
        ;;
    production|prod)
        MODE="production"
        PULL_LATEST="${MODE_ARGUMENT}"
        ;;
    -h|--help|help)
        printf '%s\n' \
            "Usage:" \
            "  $0 local \"commit message\"" \
            "  $0 production"
        exit 0
        ;;
    *)
        echo "Unknown environment: ${MODE}" >&2
        echo "Use: $0 local | production [--already-pulled]" >&2
        exit 2
        ;;
esac

if [[ "${MODE}" == "production" && -n "${PULL_LATEST}" && "${PULL_LATEST}" != "--already-pulled" ]]; then
    echo "Unknown option: ${PULL_LATEST}" >&2
    exit 2
fi

PROJECT_DIR="${SCRIPT_PROJECT_DIR}"
if [[ "${MODE}" == "production" && -d "${HOSTINGER_PROJECT_DIR}" ]]; then
    PROJECT_DIR="${HOSTINGER_PROJECT_DIR}"
fi

cd "${PROJECT_DIR}"

if [[ ! -f .env ]]; then
    echo "Missing ${PROJECT_DIR}/.env. Create it before deploying." >&2
    exit 1
fi

read_env_value() {
    local key="$1"
    local value
    value="$(awk -v target="${key}" 'index($0, target "=") == 1 { print substr($0, length(target) + 2); exit }' .env)"
    value="${value%$'\r'}"
    if [[ "${value}" == \"*\" && "${value}" == *\" ]]; then
        value="${value:1:${#value}-2}"
    elif [[ "${value}" == \'*\' && "${value}" == *\' ]]; then
        value="${value:1:${#value}-2}"
    fi
    printf '%s' "${value}"
}

# When launched from a workstation, production mode connects to Hostinger.
# On the VPS, the target directory exists and deployment continues locally.
if [[ "${MODE}" == "production" && ! -d "${HOSTINGER_PROJECT_DIR}" ]]; then
    command -v sshpass >/dev/null 2>&1 || { echo "sshpass is required for password-based deployment." >&2; exit 1; }
    ROOT_ACCESS_VALUE="${HOSTINGER_ROOT_ACCESS:-$(read_env_value HOSTINGER_ROOT_ACCESS)}"
    DEPLOY_PASSWORD="${HOSTINGER_PASSWORD:-$(read_env_value HOSTINGER_PASSWORD)}"
    SSH_TARGET="${ROOT_ACCESS_VALUE#ssh }"

    if [[ ! "${SSH_TARGET}" =~ ^[A-Za-z0-9._-]+@[A-Za-z0-9._:-]+$ ]]; then
        echo "HOSTINGER_ROOT_ACCESS must use the format: ssh user@host" >&2
        exit 1
    fi
    if [[ -z "${DEPLOY_PASSWORD}" ]]; then
        echo "HOSTINGER_PASSWORD is not configured." >&2
        exit 1
    fi

    printf -v QUOTED_REMOTE_DIR '%q' "${HOSTINGER_PROJECT_DIR}"
    REMOTE_COMMAND="cd ${QUOTED_REMOTE_DIR} && git pull origin main && { test -f bash/cicd_bash.sh || { echo 'bash/cicd_bash.sh is not present on origin/main.' >&2; exit 1; }; } && chmod +x bash/cicd_bash.sh && ./bash/cicd_bash.sh production --already-pulled"

    echo "==> Connecting to Hostinger and starting production deployment"
    SSHPASS="${DEPLOY_PASSWORD}" sshpass -e ssh \
        -o StrictHostKeyChecking=accept-new \
        "${SSH_TARGET}" \
        "${REMOTE_COMMAND}"
    exit $?
fi

command -v docker >/dev/null 2>&1 || { echo "Docker is required." >&2; exit 1; }

app() {
    docker exec "${APP_CONTAINER}" "$@"
}

require_running_container() {
    if [[ "$(docker inspect -f '{{.State.Running}}' "${APP_CONTAINER}" 2>/dev/null || true)" != "true" ]]; then
        echo "The Docker container ${APP_CONTAINER} is not running." >&2
        exit 1
    fi
}

step() {
    echo
    echo "==> $*"
}

if [[ "${MODE}" == "local" ]]; then
    APP_CONTAINER="${LOCAL_CONTAINER}"

    if [[ "$(git branch --show-current)" != "main" ]]; then
        echo "Local publishing must be run from the main branch." >&2
        exit 1
    fi

    require_running_container

    step "Building production frontend assets"
    app npm run build

    step "Staging local changes"
    git add .

    if git diff --cached --quiet; then
        echo "No staged changes to commit. Continuing with push and migration."
    else
        if [[ -z "${COMMIT_MESSAGE}" && -t 0 ]]; then
            read -r -p "Commit message: " COMMIT_MESSAGE
        fi
        if [[ -z "${COMMIT_MESSAGE}" ]]; then
            echo "A commit message is required." >&2
            echo "Use: $0 local \"your commit message\"" >&2
            exit 1
        fi

        step "Committing local changes"
        git commit -m "${COMMIT_MESSAGE}"
    fi

    step "Pushing main to origin"
    git push origin main

    step "Running migrations in the current local Laravel container"
    app php artisan migrate

    step "Running database seeders in the current local Laravel container"
    app php artisan db:seed

    step "Local publish completed successfully"
    exit 0
fi

APP_CONTAINER="${PRODUCTION_CONTAINER}"

if [[ "${PULL_LATEST}" != "--already-pulled" ]]; then
    step "Pulling main from origin"
    git pull origin main
fi

step "Installing the production Docker Compose configuration"
install -m 644 docker-compose.prod.yml docker-compose.yaml

require_running_container

step "Clearing cached Laravel state"
app php artisan optimize:clear

step "Running production migrations"
app php artisan migrate --force

step "Deployment completed successfully (${MODE})"
