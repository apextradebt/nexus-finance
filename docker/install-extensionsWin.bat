docker exec -it nextcloud_db psql -U nextcloud -c "ALTER USER nextcloud WITH PASSWORD '%AdminAdmin24!%';"
docker exec -u www-data nextcloud_app php occ app:install deck
docker exec -u www-data nextcloud_app php occ app:install notes
docker exec -u www-data nextcloud_app php occ app:install groupfolders
docker exec -u www-data nextcloud_app php occ background:cron