/*
Static asset URLs: turn a path relative to public/ into an absolute path with the deployment prefix.
The site is deployed under the GitHub Pages subdirectory /mfcp/, so images and PDFs must go through this.
Usage:
  const asset = useAsset()
  asset('assets/partners/gevico.png')   // '/mfcp/assets/partners/gevico.png'
*/
export function useAsset() {
  const base = useRuntimeConfig().app.baseURL;   // fixed to /mfcp/ in nuxt.config
  // Strip leading slashes from the incoming path so we never produce //mfcp; callers may pass them or not
  return (path: string) => `${base}${path.replace(/^\/+/, '')}`;
}
