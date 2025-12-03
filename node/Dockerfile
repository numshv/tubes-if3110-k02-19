FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install --production

COPY src ./src

# .env will be mounted as volume, not copied into image
# This is handled in docker-compose.yml

RUN mkdir -p /var/www/html/public/uploads/chat

EXPOSE 3000

CMD ["npm", "start"]
