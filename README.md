# Mondo Studio

Production runs on https://mondo-studio-pro.vercel.app from main. Static launcher plus a Node function at /api/portfolio. Use npm ci and vercel dev with an isolated private Vercel Blob store (BLOB_READ_WRITE_TOKEN) and a random 32-character STUDIO_KEY. Never commit credentials or PDFs. Changing the key invalidates existing invitations.

Portfolio uses private storage and server-checked invitations. PDFs are split into 3 MiB blocks. The library index uses conditional updates. Keep backups of original files. Workflow and QR Suite are placeholders.
