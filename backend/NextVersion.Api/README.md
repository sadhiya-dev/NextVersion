# NextVersion API

ASP.NET Core Web API targeting .NET 10.

## Run locally

From this directory, run:

```powershell
dotnet run
```

The HTTP and HTTPS launch profiles are defined in `Properties/launchSettings.json`.
When running in Development, Swagger UI is available at `/swagger`.

The Development CORS policy allows the Vite frontend at
`http://localhost:5173`. If Vite is accessed through another origin, such as
`http://127.0.0.1:5173`, add that exact origin to `appsettings.Development.json`.

Do not store secrets or connection strings in checked-in configuration files.
Use .NET user secrets locally or environment variables for sensitive settings.

## Optional Google sign-in

Create a **Web application** OAuth client in Google Cloud Console and add
`http://localhost:5173` as an authorized JavaScript origin. Add the production
frontend origin when deploying. No OAuth client secret or redirect URI is
needed for the Google Identity Services ID-token flow used by this app.

Set the same client ID for the API and frontend. From this directory, store it
in .NET User Secrets:

```powershell
dotnet user-secrets set "Authentication:Google:ClientId" "<web-client-id>"
```

In `ui-reference`, set `VITE_GOOGLE_CLIENT_ID=<web-client-id>` in an
untracked `.env.local` file, then restart Vite. The API validates the Google
ID token and continues with the existing HttpOnly session cookie. Do not put
client secrets, ID tokens, or session credentials in frontend configuration.
