import { Component } from '@angular/core';
import { IonApp, IonButton, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

@Component({
  imports: [IonApp, IonButton, IonContent, IonHeader, IonTitle, IonToolbar],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App { }
