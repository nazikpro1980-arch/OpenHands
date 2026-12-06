#!/bin/sh
# Резервная копия базы. Запуск: ./backup.sh  (копия появится в папке backups/)
# Раз в сутки: crontab -e  →  17 3 * * * cd /home/ubuntu/OpenHands/gym-stars && ./backup.sh
set -e
mkdir -p backups
f="backups/gym-$(date +%F).db"
docker compose exec -T app node -e "
const {DatabaseSync}=require('node:sqlite');
const db=new DatabaseSync('/data/gym.db');
db.exec(\"VACUUM INTO '/data/backup.tmp.db'\");
" 2>/dev/null
docker compose cp app:/data/backup.tmp.db "$f"
docker compose exec -T app rm -f /data/backup.tmp.db
# ключ шифрования паролей (без него сохранённые пароли не прочитать)
docker compose cp app:/data/.pwkey "backups/pwkey" 2>/dev/null || true
# хранить последние 14 копий
ls -1t backups/gym-*.db | tail -n +15 | xargs -r rm --
echo "Готово: $f"
