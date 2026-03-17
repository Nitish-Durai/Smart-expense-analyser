import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ApiService } from '../services/api.service';

type UploadState = 'idle' | 'uploading' | 'success' | 'error';

@Component({
  selector: 'app-upload',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './upload.component.html',
  styleUrl: './upload.component.css',
})
export class UploadComponent {
  state = signal<UploadState>('idle');
  message = signal<string>('');
  isDragging = signal(false);
  selectedFile = signal<File | null>(null);
  progress = signal(0);

  constructor(private api: ApiService, private router: Router) {}

  onDragOver(e: DragEvent) {
    e.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave() {
    this.isDragging.set(false);
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.isDragging.set(false);
    const file = e.dataTransfer?.files[0];
    if (file) this.selectFile(file);
  }

  onFileInput(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.selectFile(file);
  }

  private selectFile(file: File) {
    const allowed = ['text/csv', 'application/pdf', 'text/plain'];
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!allowed.includes(file.type) && ext !== 'csv' && ext !== 'pdf') {
      this.state.set('error');
      this.message.set('Only PDF and CSV files are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.state.set('error');
      this.message.set('File exceeds 5 MB limit.');
      return;
    }
    this.selectedFile.set(file);
    this.state.set('idle');
    this.message.set('');
  }

  upload() {
    const file = this.selectedFile();
    if (!file) return;

    this.state.set('uploading');
    this.progress.set(0);

    // Simulate progress
    const interval = setInterval(() => {
      if (this.progress() < 85) this.progress.update((p) => p + 10);
    }, 200);

    this.api.uploadFile(file).subscribe({
      next: (res) => {
        clearInterval(interval);
        this.progress.set(100);
        this.state.set('success');
        this.message.set(res.message);
        setTimeout(() => this.router.navigate(['/dashboard']), 1500);
      },
      error: (err) => {
        clearInterval(interval);
        this.progress.set(0);
        this.state.set('error');
        this.message.set(
          err.error?.message || 'Upload failed. Is the backend running?'
        );
      },
    });
  }

  reset() {
    this.state.set('idle');
    this.message.set('');
    this.selectedFile.set(null);
    this.progress.set(0);
  }
}
