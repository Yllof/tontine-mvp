export default function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload trop volumineux', code: 'PAYLOAD_TOO_LARGE' });
  }

  if (err.status === 413) {
    return res.status(413).json({ error: 'Fichier trop volumineux (max 5 Mo)', code: 'FILE_TOO_LARGE' });
  }

  console.error('[ERR]', err.message || err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Erreur interne',
    field: err.field || undefined,
    code: err.code || 'INTERNAL_ERROR'
  });
}
