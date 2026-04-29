import { Injectable } from '@angular/core';
import { jwtDecode } from 'jwt-decode';
import { TokenInterface } from './token-interface';

@Injectable({
  providedIn: 'root',
})
export class TokenDecode {
 private readonly CLIENT_ID = 'sam_app';

  getDecodedToken(): TokenInterface | null {
    const token = localStorage.getItem('token');
    if (!token) return null;
    try {
      return jwtDecode<TokenInterface>(token);
    } catch {
      return null;
    }
  }


  getRole(): string | null {
    const decoded = this.getDecodedToken();
    const clientAccess = decoded?.resource_access?.[this.CLIENT_ID];
    
    return clientAccess && clientAccess.roles.length > 0 
      ? clientAccess.roles[0] 
      : null;
  }

  hasRole(roleName: string): boolean {
    const decoded = this.getDecodedToken();
    const roles = decoded?.resource_access?.[this.CLIENT_ID]?.roles || [];
    return roles.includes(roleName);
  }

  getEmail(): string | null {
    const decoded = this.getDecodedToken();
    return decoded ? decoded.email : null;
  }

  getId(): string | null {
    const decoded = this.getDecodedToken();
    return decoded ? decoded.sub : null;
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.clear();
  }

  getExpiration(): number | null {
  const decoded = this.getDecodedToken();
  return decoded ? decoded.exp : null;
}

}
