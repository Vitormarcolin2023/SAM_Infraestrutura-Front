import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MdbFormsModule } from 'mdb-angular-ui-kit/forms';
import Swal from 'sweetalert2';
import { LoginDto } from '../../../models/login/login-dto';
import { NavbarComponent } from '../../design/navbar/navbar.component';
import { LoginService } from '../../../services/login/login.service';
import { AlunoService } from '../../../services/alunos/alunos.service';
import { Aluno } from '../../../models/aluno/aluno';
import { ProjetoService } from '../../../services/projeto/projeto.service';
import { AvaliacaoService } from '../../../services/avaliacao/avaliacao.service';
import { MentorPerfilComponent } from '../../telas-internas/mentor/mentor-perfil/mentor-perfil.component';
import { TokenDecode } from '../../../models/token/token-decode';
import { MentorService } from '../../../services/mentores/mentores.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule, MdbFormsModule, NavbarComponent],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  login: LoginDto = { email: '', senha: '' };
  isLoading = false;
  isAvaliacaoPendente = false;

  loginService = inject(LoginService);
  router = inject(Router);

  alunoService = inject(AlunoService);
  mentorService = inject(MentorService);
  projetoService = inject(ProjetoService);
  avaliacaoService = inject(AvaliacaoService);

  tokenDecode = inject(TokenDecode);

  constructor() {
    this.loginService.deleteToken();
  }

  logar() {
    if (this.isLoading) {
      return;
    }
    this.isLoading = true;

    this.loginService.login(this.login).subscribe({
      next: (response: any) => {
        const token = response.accessToken;
        this.loginService.setToken(token);

        var role = this.tokenDecode.getRole();

        if (role) {
          this.handleRoleNavigation(role);
        }

        this.isLoading = false;
      },
      error: (erro) => {
        Swal.fire({
          icon: 'error',
          title: 'Falha na Autenticação',
          text: 'Usuário ou senha inválidos.',
        });

        this.isLoading = false;
        this.login = { email: '', senha: '' };
        this.loginService.deleteToken();
      },
    });
  }

  handleRoleNavigation(role: string): void {
    switch (role) {
      case 'ALUNO':
        this.alunoService.getMyProfile().subscribe({
          next: (res) => {
            if (res.id) {
              this.verificaAvaliacao(res.id);
            }
            this.isLoading = false;
          },
          error: (e) => {
            Swal.fire({
              icon: 'error',
              title: 'Erro ao carregar dados do aluno',
              text: e.error,
            });
            this.isLoading = false;
          },
        });
        break;
      case 'MENTOR':
        this.mentorService.getMyProfile().subscribe({
          next: (res) => {
            const safeStatus = res.statusMentor;
            if (safeStatus === 'ATIVO') {
              this.router.navigate(['/mentor-perfil']);
            } else if (safeStatus === 'PENDENTE') {
              Swal.fire({
                icon: 'info',
                title: 'Perfil em Análise',
                text: 'Sua solicitação para ser mentor está em análise.',
              });
            } else if (safeStatus === 'INATIVO') {
              Swal.fire({
                icon: 'warning',
                title: 'Perfil Inativo',
                text: 'Seu perfil de mentor está inativo.',
              });
            } else {
              Swal.fire({
                icon: 'warning',
                title: 'Erro no Status',
                text: 'O status do seu perfil é inválido.',
              });
            }
          },
          error: (err) => {
            console.log(err.error);
          },
        });
        break;
      case 'COORDENADOR':
      case 'PROFESSOR':
        this.router.navigate(['funcionario-perfil']);
        break;
    }
  }

  verificaAvaliacao(alunoId: number) {
    this.projetoService
      .buscarProjetoAguardandoAvaliacaoAluno(alunoId)
      .subscribe({
        next: (projeto) => {
          if (projeto.id) {
            this.avaliacaoService
              .alunoRespondeuAvaliacao(alunoId, projeto.id)
              .subscribe({
                next: (res) => {
                  if (!res) {
                    this.isAvaliacaoPendente = true;
                    this.router.navigate(['/avaliacao/alunos-mentores']);
                  } else if (res) {
                    this.isAvaliacaoPendente = false;
                    this.router.navigate(['/visual-projeto']);
                  }
                },
              });
          }
        },
        error: (err) => {
          this.isAvaliacaoPendente = false;
          this.router.navigate(['/visual-projeto']);
        },
      });
  }
}
