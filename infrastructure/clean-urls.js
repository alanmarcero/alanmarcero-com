// eslint-disable-next-line @typescript-eslint/no-unused-vars -- CloudFront invokes this entry point.
function handler(event) {
  var request = event.request;
  var uri = request.uri;

  if (uri.indexOf("\\") !== -1 || /%5c/i.test(uri)) {
    return { statusCode: 400, statusDescription: "Bad Request" };
  }

  if (uri.replace(/\/+$/, '') === '/api/contact') {
    request.headers['x-site-viewer-ip'] = { value: event.viewer.ip };
  }

  // API requests keep their original path.
  if (uri.indexOf('/api') === 0) return request;

  // Root and index.html: leave alone.
  if (uri === '/' || uri === '/index.html') return request;

  // Canonicalize: 301 any /foo.html to the clean /foo.
  if (uri.length > 5 && uri.slice(-5) === '.html') {
    var cleanLocation = uri.slice(0, -5);
    if (cleanLocation.indexOf('/pages/') === 0) {
      cleanLocation = cleanLocation.slice(6);
    }
    if (cleanLocation.length >= 6 && cleanLocation.slice(-6) === '/index') {
      cleanLocation = cleanLocation.slice(0, -6);
    }
    cleanLocation = '/' + cleanLocation.replace(/^\/+/, '');
    return {
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: {
        location: { value: cleanLocation },
        'cache-control': { value: 'public, max-age=3600' }
      }
    };
  }

  // Extension-less path -> transparently rewrite to pages/ at origin.
  // Static assets all carry an extension (.js/.css/.webp/.zip/...)
  // and pass through untouched.
  if (uri.indexOf('.') === -1) {
    var stripped = uri.replace(/\/$/, '');

    if (stripped === '/neworleans-tours' || stripped === '/neworleans/tours') {
      request.uri = '/pages/neworleans/tours.html';
      return request;
    }

    var pathPart = stripped.indexOf('/') === 0 ? stripped.slice(1) : stripped;
    if (pathPart.indexOf('/') === -1) {
      request.uri = '/pages/' + pathPart + '/index.html';
    } else {
      request.uri = '/pages/' + pathPart + '.html';
    }
    return request;
  }

  return request;
}
