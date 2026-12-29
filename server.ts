import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import multer from 'multer';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const BOOTSTRAPPED_ADMIN_EMAIL = 'ashutosh7yadav@gmail.com';

// Verify projectId is configured before initializing firebase-admin (no IAM needed for verifyIdToken)
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const ALLOWED_FOLDERS = new Set(['hostel-images', 'hostel-videos', 'hostel-branding']);
const UPLOADS_ROOT = path.resolve(__dirname, 'uploads');

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/ogg': '.ogv',
};

const EXT_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ogv': 'video/ogg',
};

const SAFE_FILENAME_RE = /^[a-zA-Z0-9_-]+\.(jpg|png|webp|gif|avif|mp4|webm|mov|ogv)$/;

// Ensure upload directories exist
for (const folder of ALLOWED_FOLDERS) {
  fs.mkdirSync(path.join(UPLOADS_ROOT, folder), { recursive: true });
}

function resolveSafeUploadPath(folder: string, filename?: string): string | null {
  if (!ALLOWED_FOLDERS.has(folder)) return null;
  const folderDir = path.resolve(UPLOADS_ROOT, folder);
  if (!folderDir.startsWith(UPLOADS_ROOT + path.sep)) return null;
  if (!filename) return folderDir;
  if (!SAFE_FILENAME_RE.test(filename)) return null;
  const fullPath = path.resolve(folderDir, filename);
  if (!fullPath.startsWith(folderDir + path.sep)) return null;
  return fullPath;
}

async function requireAdminAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in to the Admin Dashboard.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing sign-in token.' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email_verified || decoded.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL) {
      res.status(403).json({ error: 'Only the authorized hostel administrator can upload or delete media.' });
      return;
    }
    next();
  } catch {
    res.status(401).json({ error: 'Your session expired. Please sign in again.' });
  }
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const rawFolder = typeof req.body?.folder === 'string' ? req.body.folder : 'hostel-images';
    const safeDir = resolveSafeUploadPath(rawFolder);
    if (!safeDir) {
      cb(new Error('Invalid upload folder.'), '');
      return;
    }
    cb(null, safeDir);
  },
  filename: (_req, file, cb) => {
    const ext = MIME_TO_EXT[file.mimetype];
    if (!ext) {
      cb(new Error('Unsupported file format.'), '');
      return;
    }
    cb(null, `${Date.now()}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 80 * 1024 * 1024, // 80 MB max (videos); images checked to 10 MB below
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!MIME_TO_EXT[file.mimetype]) {
      cb(new Error('Unsupported file type. Upload JPG, PNG, WebP, GIF, AVIF, MP4, WebM, MOV, or OGG.'));
      return;
    }
    cb(null, true);
  },
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Upload endpoint (admin only)
  app.post('/api/media/upload', requireAdminAuth, (req: Request, res: Response) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({ error: 'File is too large. Maximum size is 80 MB for videos.' });
          return;
        }
        const message = err instanceof Error ? err.message : 'Upload failed.';
        res.status(400).json({ error: message });
        return;
      }

      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'No file received.' });
        return;
      }

      const savedFolder = path.basename(path.dirname(file.path));
      const folder = ALLOWED_FOLDERS.has(savedFolder) ? savedFolder : 'hostel-images';

      // Enforce 10 MB limit strictly for images
      if (file.mimetype.startsWith('image/') && file.size > 10 * 1024 * 1024) {
        fs.unlink(file.path, () => {});
        res.status(413).json({ error: 'Image file size must be 10 MB or less.' });
        return;
      }

      res.status(201).json({
        url: `/api/media/${folder}/${file.filename}`,
        filename: file.filename,
        mimeType: file.mimetype,
        size: file.size,
      });
    });
  });

  // Public media streaming endpoint (supports Range requests for smooth video seeking)
  app.get('/api/media/:folder/:filename', (req: Request, res: Response) => {
    const folder = String(req.params.folder || '');
    const filename = String(req.params.filename || '');
    const safePath = resolveSafeUploadPath(folder, filename);
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).json({ error: 'Media file not found.' });
      return;
    }
    const ext = path.extname(filename).toLowerCase();
    const contentType = EXT_TO_MIME[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Accept-Ranges', 'bytes');
    res.sendFile(safePath);
  });

  // Delete endpoint (admin only)
  app.delete('/api/media/:folder/:filename', requireAdminAuth, (req: Request, res: Response) => {
    const folder = String(req.params.folder || '');
    const filename = String(req.params.filename || '');
    const safePath = resolveSafeUploadPath(folder, filename);
    if (!safePath) {
      res.status(400).json({ error: 'Invalid media path.' });
      return;
    }
    if (!fs.existsSync(safePath)) {
      res.json({ deleted: false });
      return;
    }
    fs.unlink(safePath, (err) => {
      if (err) {
        res.status(500).json({ error: 'Could not delete media file.' });
        return;
      }
      res.json({ deleted: true });
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shiv Shakti Boys Hostel server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
