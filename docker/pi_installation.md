Télécharger l'os raspberry pi OSLite sans interface pour sauvegarder de la RAM 
Dans la configuration de l'image je configure l'utilisateur et le mdp et active le mode SSH

Installer Docker : 
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

Importer le docker compose et l'installer 
cd ~/docker
docker compose up -d

