FROM node:18-alpine
WORKDIR /app

# Create a non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

COPY package*.json ./
RUN npm install --production

# Скопировать исходники
COPY . .

# Change ownership of the app directory to the nodejs user
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Запуск: pm2-runtime для кластерного режима, или node server.js для одиночного
CMD ["node", "app.js"]