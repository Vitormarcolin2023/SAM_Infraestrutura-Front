export const environment = {
  production: false,
  SERVIDOR: 'https://sam.api.local:8443',
  keycloak: {
    url: 'http://auth.local:8081', // A URL exata que o Backend também precisa conhecer
    realm: 'SAM',
    clientId: 'sam_app',
  }
};