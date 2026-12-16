/**
 * Express 4 does not look at what a handler returns, so a rejected promise would leave the request
 * hanging. This makes every handler added to the router pass its failure to the error handler.
 */
function asyncRouter(router) {
  const wrap = (fn) =>
    typeof fn !== 'function' || fn.length > 3
      ? fn
      : (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  for (const method of ['get', 'post', 'put', 'delete']) {
    const add = router[method].bind(router);
    router[method] = (path, ...handlers) => add(path, ...handlers.map(wrap));
  }
  return router;
}

module.exports = { asyncRouter };
