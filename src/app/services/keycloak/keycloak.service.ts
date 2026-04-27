import { Injectable } from '@angular/core';
import Keycloak from 'keycloak-js';
import { UserProfile } from './user-profile';

@Injectable({
  providedIn: 'root'
})
export class KeycloakService {

  private keycloak: Keycloak | undefined;
  private profile: UserProfile | undefined;

  get get_keycloak() {

    if(!this.keycloak) {
      this.keycloak = new Keycloak({
        url: 'http://localhost:8081',
        realm: 'SAM',
        clientId: 'sam_frontend'
      });
    }
    return this.keycloak
  }

  get get_profile(): UserProfile | undefined {
    return this.profile;
  }

  constructor() { }

  async init() {
    const authenticated: boolean = await this.get_keycloak.init({
      onLoad: 'login-required',
      
    });

    if (authenticated) {
      this.profile = (await this.get_keycloak?.loadUserProfile()) as UserProfile;
      this.profile.token = this.get_keycloak?.token;
    }
  }

  login() {
    return this.keycloak?.login();
  }

  logout() {
    return this.keycloak?.logout({redirectUri: 'http://localhost:4200'});
  }

}
