// Visitors on the old shared address are sent to the new domain (path and ?lang=en are kept).
// Only page addresses reach this file (see run_worker_first); other files are served directly.
const OLD = 'sheep-pop.nacre8s.workers.dev';
const NEW = 'sheep.xneoxgenesisx.com';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === OLD) {
      url.hostname = NEW;
      url.protocol = 'https:';
      return Response.redirect(url.href, 301);
    }
    return env.ASSETS.fetch(request);
  }
};
