# Serve os arquivos do jogo. O contexto é a raiz do repositório (ver docker-compose.yml).
FROM nginx:1.29-alpine
COPY servidor/jogo.nginx.conf /etc/nginx/conf.d/default.conf
COPY 200.html /usr/share/nginx/html/index.html
COPY 200.html /usr/share/nginx/html/200.html
COPY manifest.json sw.js privacidade.html excluir-conta.html /usr/share/nginx/html/
COPY icones /usr/share/nginx/html/icones
COPY css /usr/share/nginx/html/css
COPY fontes /usr/share/nginx/html/fontes
COPY js /usr/share/nginx/html/js
