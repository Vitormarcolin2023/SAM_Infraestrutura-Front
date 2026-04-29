import { ApplicationConfig, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { LoginService } from './services/login/login.service';
import { meuhttpInterceptor } from './services/interceptor/meuhttp.interceptor';
import { KeycloakService } from './services/keycloak/keycloak.service';


export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes), 
    provideHttpClient(
      withInterceptors([meuhttpInterceptor])
    ),
    /*provideAppInitializer(() => {
      const kcService = inject(KeycloakService)
      return kcService.init();
    })*/
  ]
  
};