// import { Injectable } from '@angular/core';
// import { HttpClient, HttpHeaders } from '@angular/common/http';
// import { Observable, tap } from 'rxjs';

// @Injectable({
//   providedIn: 'root'
// })
// export class ApiService {
//   private baseUrl = 'http://localhost:3000/api';
//   private tokenKey = 'appPedidos_token';

//   constructor(private http: HttpClient) {}

//   login(usr_usuario: string, usr_clave: string): Observable<any> {
//     return this.http.post<any>(`${this.baseUrl}/login`, { usr_usuario, usr_clave }).pipe(
//       tap((resp) => {
//         const token = resp?.token || resp?.data?.token;
//         if (token) {
//           localStorage.setItem(this.tokenKey, token);
//         }
//       })
//     );
//   }

//   getClientes(): Observable<any> {
//     const token = localStorage.getItem(this.tokenKey) || '';
//     const headers = new HttpHeaders({
//       Authorization: `Bearer ${token}`
//     });
//     return this.http.get<any>(`${this.baseUrl}/clientes`, { headers });
//   }

//   logout(): void {
//     localStorage.removeItem(this.tokenKey);
//   }
// }


import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = environment.apiUrl;
  private tokenKey = 'appPedidos_token';

  constructor(private http: HttpClient) {}

  login(usr_usuario: string, usr_clave: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/login`, { usr_usuario, usr_clave }).pipe(
      tap((resp) => {
        const token = resp?.token || resp?.data?.token;
        if (token) {
          localStorage.setItem(this.tokenKey, token);
        }
      })
    );
  }

  getClientes(): Observable<any> {
    const token = localStorage.getItem(this.tokenKey) || '';
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
    return this.http.get<any>(`${this.baseUrl}/clientes`, { headers });
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
  }
}