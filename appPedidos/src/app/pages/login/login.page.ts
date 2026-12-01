import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonInput, IonItem, IonLabel, IonText, IonTitle, IonToolbar } from '@ionic/angular';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonButton,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonText,
    IonTitle,
    IonToolbar
  ]
})
export class LoginPage {
  usr_usuario = '';
  usr_clave = '';
  errorMsg = '';
  cargando = false;

  constructor(private apiService: ApiService, private router: Router) {}

  ingresar(): void {
    this.errorMsg = '';
    this.cargando = true;

    this.apiService.login(this.usr_usuario, this.usr_clave).subscribe({
      next: () => {
        this.cargando = false;
        this.router.navigate(['/clientes']);
      },
      error: (err) => {
        this.cargando = false;
        this.errorMsg = err?.error?.message || 'Credenciales inválidas';
      }
    });
  }
}