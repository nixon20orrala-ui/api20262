import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonButton, IonButtons, IonContent, IonHeader, IonItem, IonLabel, IonList, IonSpinner, IonText, IonTitle, IonToolbar } from '@ionic/angular';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-clientes',
  templateUrl: './clientes.page.html',
  styleUrls: ['./clientes.page.scss'],
  imports: [
    CommonModule,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonSpinner,
    IonText,
    IonTitle,
    IonToolbar
  ]
})
export class ClientesPage implements OnInit {
  clientes: any[] = [];
  cargando = false;
  errorMsg = '';

  constructor(
    private apiService: ApiService,
    private router: Router,
    private changeDetector: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarClientes();
  }

  cargarClientes(): void {
    this.cargando = true;
    this.errorMsg = '';

    this.apiService.getClientes().subscribe({
      next: (resp) => {
        this.clientes = resp?.data ?? resp ?? [];
        this.cargando = false;
        this.changeDetector.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.errorMsg = err?.error?.message || 'No se pudieron cargar los clientes';
        this.changeDetector.markForCheck();
        if (err.status === 401) {
          this.router.navigate(['/login']);
        }
      }
    });
  }

  cerrarSesion(): void {
    this.apiService.logout();
    this.router.navigate(['/login']);
  }
}