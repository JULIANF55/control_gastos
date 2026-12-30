process.env.VITE_PUBLIC_WEB = 'true';
const { build } = await import('vite');
await build();
