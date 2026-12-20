export default async function request(method, endpoint, body) {
  const token = window.localStorage.getItem("auth_token");

  // FormData (file uploads) is sent as is: the browser sets the multipart
  // Content-Type itself, including its boundary
  const isForm = body instanceof FormData;

  const options = {
    method: method,
    headers: {
      authorization: token ? `Bearer ${token}` : null,
      accept: "application/json",
    },
  };
  if (!isForm) options.headers["Content-Type"] = "application/json";
  if (method != "GET") options["body"] = isForm ? body : JSON.stringify(body);

  try {
    const req = await fetch(import.meta.env.VITE_APIHOST + endpoint, options);
    if (req.ok) {
      const contentType = req.headers.get("content-type");
      if (contentType && contentType.indexOf("application/json") !== -1)
        return await req.json();
    } else {
      const contentType = req.headers.get("content-type");
      if (contentType && contentType.indexOf("application/json") !== -1) {
        const response = await req.json();
        console.log(response);
        // return {
        //   error: { status: req.status, details: response },
        // };
        return response;
      }

      return { error: { status: req.status } };
    }
  } catch (e) {
    console.log(e);
    return { error: e };
  }
}
