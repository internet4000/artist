// $app/state, for the CMS preview: no router there; the page's data is given to the layout directly.
export const page = { data: {}, params: {}, route: { id: null }, status: 200, error: null, url: new URL(location.href) };
