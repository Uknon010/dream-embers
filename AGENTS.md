# Project decisions

- Treat client-supplied derived values and external request fields as untrusted; enforce their integrity at database and edge-function boundaries because both APIs are directly callable.