FROM node:20-alpine AS base
WORKDIR /app

# Install OpenSSL (required by Prisma on Alpine)
RUN apk add --no-cache openssl

# Install dependencies (skip postinstall since prisma schema isn't copied yet)
COPY package*.json ./
RUN npm install --ignore-scripts

# Copy source (includes prisma/schema.prisma)
COPY . .

# Now generate Prisma client with schema available
RUN npx prisma generate

EXPOSE 3000
CMD ["npm", "run", "dev"]
