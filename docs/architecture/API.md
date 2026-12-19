# API

`GET /actuator/health` returns `{"status":"UP"}` when the service and its health contributors are healthy. Details are suppressed. A non-2xx response or unreachable service is shown as unavailable by the frontend. No `/api/v1` business endpoints are implemented yet.
