import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzStepsModule } from 'ng-zorro-antd/steps';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-signup',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    NzFormModule,
    NzInputModule,
    NzButtonModule,
    NzCardModule,
    NzIconModule,
    NzCheckboxModule,
    NzStepsModule,
  ],
  templateUrl: './signup.html',
  styleUrl: './signup.scss',
})
export class Signup {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private toastr = inject(ToastrService);

  signupForm: FormGroup;
  otpForm: FormGroup;
  isLoading = false;
  passwordVisible = false;
  currentStep = 0;
  userEmail = '';
  resendCountdown = 0;
  private resendTimer: any;

  constructor() {
    this.signupForm = this.fb.group(
      {
        name: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', [Validators.required]],
        agreeTerms: [false, [Validators.requiredTrue]],
      },
      { validators: this.passwordMatchValidator },
    );

    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
    });
  }

  get confirmPasswordError(): string {
    const control = this.signupForm.get('confirmPassword');
    if (control?.hasError('required')) {
      return 'Please confirm your password';
    }
    if (this.signupForm.hasError('passwordMismatch')) {
      return 'Passwords do not match';
    }
    return '';
  }

  passwordMatchValidator(
    form: AbstractControl,
  ): { [key: string]: boolean } | null {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    if (password !== confirmPassword) {
      return { passwordMismatch: true };
    }
    return null;
  }

  async onSubmit(): Promise<void> {
    if (this.signupForm.valid) {
      this.isLoading = true;
      const { name, email, password } = this.signupForm.value;

      const result = await this.authService.initiateSignup({ name, email, password });

      this.isLoading = false;

      if (result.success) {
        this.userEmail = email;
        this.currentStep = 1;
        this.toastr.success(result.message, 'Success');
        this.startResendCountdown();
      } else {
        this.toastr.error(result.message, 'Error');
      }
    } else {
      Object.values(this.signupForm.controls).forEach((control) => {
        if (control.invalid) {
          control.markAsDirty();
          control.updateValueAndValidity();
        }
      });
    }
  }

  async verifyOtp(): Promise<void> {
    if (this.otpForm.valid) {
      this.isLoading = true;
      const { otp } = this.otpForm.value;

      const result = await this.authService.verifyOtp({
        email: this.userEmail,
        code: otp,
      });

      this.isLoading = false;

      if (result.success) {
        this.toastr.success('Account created successfully!', 'Welcome');
        this.router.navigate(['/dashboard']);
      } else {
        this.toastr.error(result.message, 'Error');
      }
    } else {
      this.otpForm.get('otp')?.markAsDirty();
      this.otpForm.get('otp')?.updateValueAndValidity();
    }
  }

  async resendOtp(): Promise<void> {
    if (this.resendCountdown > 0) return;

    this.isLoading = true;
    const result = await this.authService.resendOtp(this.userEmail);
    this.isLoading = false;

    if (result.success) {
      this.toastr.success(result.message, 'Success');
      this.startResendCountdown();
    } else {
      this.toastr.error(result.message, 'Error');
    }
  }

  private startResendCountdown(): void {
    this.resendCountdown = 60;
    if (this.resendTimer) {
      clearInterval(this.resendTimer);
    }
    this.resendTimer = setInterval(() => {
      this.resendCountdown--;
      if (this.resendCountdown <= 0) {
        clearInterval(this.resendTimer);
      }
    }, 1000);
  }

  goBack(): void {
    this.currentStep = 0;
    this.otpForm.reset();
    if (this.resendTimer) {
      clearInterval(this.resendTimer);
    }
  }
}
