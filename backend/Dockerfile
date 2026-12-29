# Backend Decant Temcy (Express 5, Node >= 18). Belum pernah di-build dari sandbox: uji di mesinmu.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
# Hanya skrip penyiapan akun; skrip uji beban tidak ikut ke image produksi
COPY scripts/create_sysadmin.js scripts/create_respondent_accounts.js ./scripts/
# Gambar produk bawaan: Docker menyalinnya ke volume uploads saat volume itu pertama kali dibuat
COPY --chown=node:node uploads/products ./uploads/products
# Folder unggahan gambar produk/avatar; di-mount sebagai volume agar tidak hilang saat container diganti
# Hanya folder unggahan yang perlu bisa ditulis. chown seluruh /app menyalin ulang node_modules dan sangat lambat.
RUN mkdir -p uploads/avatars uploads/payments && chown node:node uploads uploads/avatars uploads/payments
USER node
EXPOSE 5000
CMD ["node", "src/app.js"]
