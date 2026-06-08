import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ValidatorFn,
  AbstractControl,
  ValidationErrors,
  FormsModule,
} from '@angular/forms';
import { Projeto } from '../../../models/projeto/projeto';
import { MentorService } from '../../../services/mentores/mentores.service';
import { AreaDeAtuacaoService } from '../../../services/areaDeAtuacao/area-de-atuacao.service';
import { CommonModule } from '@angular/common';
import { Mentor } from '../../../models/mentor/mentor';
import { AreaDeAtuacao } from '../../../models/areadeatuacao/areadeatuacao';
import { ProjetoService } from '../../../services/projeto/projeto.service';
import Swal from 'sweetalert2';
import { SidebarComponent } from '../../design/sidebar/sidebar.component';
import { ActivatedRoute, Router } from '@angular/router';
import { GrupoService } from '../../../services/grupo/grupo.service';
import { ReactiveFormsModule } from '@angular/forms';
import { AlunoService } from '../../../services/alunos/alunos.service';
import { Professor } from '../../../models/professor/professor';

@Component({
  selector: 'app-criar-projeto',
  templateUrl: './criar-projeto.component.html',
  styleUrls: ['./criar-projeto.component.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SidebarComponent],
})
export class CriarProjetoComponent implements OnInit {
  formProjeto!: FormGroup;
  modoEdicao = false;
  carregando = false;
  modalAberto = false;
  idProjeto: number | null = null;

  mentores: Mentor[] = [];
  areasDeAtuacao: AreaDeAtuacao[] = [];
  grupos: any[] = [];

  // Lista apenas para armazenar os professores vindos do grupo (para exibição)
  professoresSelecionados: Professor[] = [];

  mentoresFiltradosModal: Mentor[] = [];
  areaSelecionadaNoModal: AreaDeAtuacao | null = null;
  listaOriginalMentoresModal: Mentor[] = [];

  filtroNome: string = '';
  semGrupo = false;

  periodosDisponiveis: string[] = [
    '1º Período',
    '2º Período',
    '3º Período',
    '4º Período',
    '5º Período',
    '6º Período',
    '7º Período',
    '8º Período',
    '9º Período',
    '10º Período',
  ];

  constructor(
    private fb: FormBuilder,
    private mentorService: MentorService,
    private areaService: AreaDeAtuacaoService,
    private projetoService: ProjetoService,
    private router: Router,
    private route: ActivatedRoute,
    private grupoService: GrupoService,
    private alunoService: AlunoService
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.carregarGrupos();
    this.carregarDadosIniciais();
    this.monitorarAreaDeAtuacao();
    this.monitorarDataInicio();

    this.route.params.subscribe((params) => {
      const id = params['id'];
      if (id) {
        this.modoEdicao = true;
        this.idProjeto = +id;
        this.carregarProjeto(this.idProjeto);
      }
    });
  }

  nomesProfessoresFormatados: string = 'Nenhum professor vinculado ao grupo.';

  atualizarNomesProfessores(): void {
    if (!this.professoresSelecionados || this.professoresSelecionados.length === 0) {
      this.nomesProfessoresFormatados = 'Nenhum professor vinculado ao grupo.';
      return;
    }
    
    this.nomesProfessoresFormatados = this.professoresSelecionados.map((p) => p.nome).join(', ');
}
  private monitorarDataInicio(): void {
    console.log("entra")
    this.formProjeto
      .get('dataInicioProjeto')
      ?.valueChanges.subscribe((inicio) => {
        // Validação para evitar datas malucas (ex: ano 20226)
        if (!inicio || inicio.length < 10) {
          this.formProjeto.get('dataFinalProjeto')?.setValue('');
          return;
        }
        const dataInicio = new Date(inicio);
        if (isNaN(dataInicio.getTime())) return;

        const dataFinalAutomatico = new Date(dataInicio);
        dataFinalAutomatico.setMonth(dataFinalAutomatico.getMonth() + 6);
        const dataFinalFormatada = dataFinalAutomatico
          .toISOString()
          .split('T')[0];

        this.formProjeto
          .get('dataFinalProjeto')
          ?.setValue(dataFinalFormatada, { emitEvent: false });
      });
  }

  initForm() {
    console.log("aqui")
    this.formProjeto = this.fb.group(
      {
        nomeDoProjeto: ['', Validators.required],
        descricao: ['', Validators.required],
        periodo: ['', Validators.required],
        dataInicioProjeto: ['', Validators.required],
        dataFinalProjeto: ['', Validators.required],
        areaDeAtuacao: [null, Validators.required],
        mentor: [{ value: null, disabled: true }, Validators.required],
        grupo: [null, Validators.required],
        professores: [[], Validators.required], 
      },
      {
        validators: [this.validarDatasProjeto()],
      }
    );
  }

  carregarDadosIniciais() {
    this.areaService.findAll().subscribe((data) => {
      this.areasDeAtuacao = data;
      if (!this.modoEdicao && this.alunoService.getAlunoLogadoId()) {
        this.preencherAreaDeAtuacaoDoAluno();
      }
    });
  }

  preencherAreaDeAtuacaoDoAluno(): void {
    this.areaService.findAreaDeAtuacaoByAlunoLogado().subscribe({
      next: (areaDoAluno) => {
        if (areaDoAluno) {
          const areaCorrespondente = this.areasDeAtuacao.find(
            (a) => a.id === areaDoAluno.id
          );
          if (areaCorrespondente) {
            this.formProjeto.patchValue({ areaDeAtuacao: areaCorrespondente });
          }
        }
      },
      error: (err) => {
        console.error('Nenhuma área encontrada para o aluno.', err);
      },
    });
  }

  monitorarAreaDeAtuacao(): void {
    console.log("a")
    this.formProjeto
      .get('areaDeAtuacao')
      ?.valueChanges.subscribe((areaSelecionada) => {
        const mentorControl = this.formProjeto.get('mentor');
        this.mentores = [];
        mentorControl?.reset();

        if (areaSelecionada && areaSelecionada.id) {
          mentorControl?.enable();
          this.mentorService
            .findByAreaDeAtuacao(areaSelecionada.id)
            .subscribe((data) => {
              this.mentores = data;
            });
        } else {
          mentorControl?.disable();
        }
      });
  }

  carregarGrupos(): void {
    console.log("b")
    this.grupoService.getGrupos().subscribe({
      next: (res) => {
        this.grupos = res;
        if (!this.modoEdicao && this.alunoService.getAlunoLogadoId()) {
          this.preencherGrupoDoAluno();
        }
      },
      error: (err) => console.error('Erro ao carregar grupos:', err),
    });
  }

  preencherGrupoDoAluno(): void {
    console.log("preenchendo grupo")
    this.grupoService.findGrupoByAlunoLogado().subscribe({
      next: (grupoDoAluno) => {
        if (grupoDoAluno) {
          const grupoCorrespondente = this.grupos.find(
            (g) => g.id === grupoDoAluno.id
          );

          if (grupoCorrespondente) {
            // 1. Define o Grupo
            this.formProjeto.patchValue({ grupo: grupoCorrespondente });
            this.semGrupo = false;

            // 2. Define o Período automaticamente (se houver no grupo)
            if (grupoCorrespondente.periodo) {
              this.formProjeto.patchValue({
                periodo: grupoCorrespondente.periodo,
              });
            }

            // 3. Define os Professores automaticamente
            if (
              grupoCorrespondente.professores &&
              grupoCorrespondente.professores.length > 0
            ) {
              this.professoresSelecionados = grupoCorrespondente.professores;
              this.formProjeto.patchValue({
                professores: this.professoresSelecionados,
              });
              this.atualizarNomesProfessores();
            }

            // Verifica se já tem projeto
            this.verificarProjetoDoGrupo(grupoCorrespondente.id);
            this.formProjeto.enable();
          }
        } else {
          this.tratarUsuarioSemGrupo();
        }
      },
      error: (err) => {
        console.error('Nenhum grupo encontrado.', err);
        this.tratarUsuarioSemGrupo();
      },
    });
  }

  private tratarUsuarioSemGrupo() {
    console.log("c")
    this.semGrupo = true;
    this.formProjeto.disable();
    setTimeout(() => {
      this.exibirAlertaSemGrupo();
    }, 0);
  }

  verificarProjetoDoGrupo(idGrupo: number): void {
    // Se estiver editando, não precisa verificar bloqueio
    if (this.modoEdicao) return;

    this.projetoService.findByGrupo(idGrupo).subscribe({
      next: (projeto) => {
        if (projeto && projeto.id) {
          Swal.fire({
            icon: 'warning',
            title: 'Este grupo já possui um projeto!',
            text: `Já existe o projeto "${
              projeto.nomeDoProjeto || 'Desconhecido'
            }" cadastrado.`,
          });
          this.formProjeto.disable();
        }
      },
      error: (err) => {
        // Se der 404, significa que NÃO tem projeto, então pode criar (Sucesso)
        if (err.status === 404) return;

        console.error('Erro ao verificar projeto:', err);
      },
    });
  }

  exibirAlertaSemGrupo(): void {
    Swal.fire({
      title: 'Você não está em um grupo',
      text: 'Para criar um projeto, é necessário estar em um grupo.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Criar grupo',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.router.navigate(['/grupo/criar-grupo']);
      }
    });
  }

  carregarProjeto(id: number) {
    this.projetoService.findById(id).subscribe((projeto) => {
      if (projeto.areaDeAtuacao && projeto.areaDeAtuacao.id) {
        this.mentorService
          .findByAreaDeAtuacao(projeto.areaDeAtuacao.id)
          .subscribe((mentoresDaArea: Mentor[]) => {
            this.mentores = mentoresDaArea;

            // Carrega professores para exibição no modo edição
            if (projeto.professores) {
              this.professoresSelecionados = projeto.professores;
              this.atualizarNomesProfessores();
            }

            this.formProjeto.patchValue({
              nomeDoProjeto: projeto.nomeDoProjeto,
              descricao: projeto.descricao,
              periodo: projeto.periodo,
              dataInicioProjeto: projeto.dataInicioProjeto,
              dataFinalProjeto: projeto.dataFinalProjeto,
              areaDeAtuacao: this.areasDeAtuacao.find(
                (a) => a.id === projeto.areaDeAtuacao?.id
              ),
              mentor: this.mentores.find((m) => m.id === projeto.mentor?.id),
              grupo: this.grupos.find((g) => g.id === projeto.grupo?.id),
              professores: projeto.professores,
            });

            this.formProjeto.get('mentor')?.enable();
          });
      }
    });
  }

  validarDatasProjeto(): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const inicio = group.get('dataInicioProjeto')?.value;
      const fim = group.get('dataFinalProjeto')?.value;
      if (!inicio || !fim) return null;
      return new Date(inicio) > new Date(fim) ? { dataInvalida: true } : null;
    };
  }

  onAreaDeAtuacaoChange(): void {
    const areaSelecionada = this.formProjeto.get('areaDeAtuacao')?.value;
    if (!areaSelecionada) {
      this.mentores = [];
      this.formProjeto.get('mentor')?.reset();
      this.formProjeto.get('mentor')?.disable();
      return;
    }
    this.mentorService.findByAreaDeAtuacao(areaSelecionada.id).subscribe({
      next: (mentores) => {
        this.mentores = mentores;
        this.formProjeto.get('mentor')?.enable();
      },
      error: (err) => console.error('Erro ao buscar mentores:', err),
    });
  }

  // --- Lógica do Modal de Mentors ---
  abrirModalMentor(): void {
    this.modalAberto = true;
    this.areaSelecionadaNoModal =
      this.formProjeto.get('areaDeAtuacao')?.value || null;
    this.trocarAreaNoModal();
  }

  fecharModalMentor(): void {
    this.modalAberto = false;
  }

  trocarAreaNoModal(): void {
    if (!this.areaSelecionadaNoModal || !this.areaSelecionadaNoModal.id) {
      this.mentoresFiltradosModal = [];
      return;
    }
    this.mentorService
      .findByAreaDeAtuacao(this.areaSelecionadaNoModal.id)
      .subscribe((mentores) => {
        this.listaOriginalMentoresModal = mentores.filter(
          (m) => m.statusMentor === 'ATIVO'
        );
        this.filtrarMentoresModal();
      });
  }

  filtrarMentoresModal(event?: Event): void {
    if (event) {
      this.filtroNome = (event.target as HTMLInputElement).value
        .toLowerCase()
        .trim();
    }
    this.mentoresFiltradosModal = this.listaOriginalMentoresModal.filter((m) =>
      m.nome.toLowerCase().includes(this.filtroNome ?? '')
    );
  }

  selecionarMentor(mentor: Mentor): void {
    this.formProjeto.get('mentor')?.setValue(mentor);
    this.modalAberto = false;
  }

  onSubmit() {
    if (this.formProjeto.disabled) {
      Swal.fire({
        icon: 'warning',
        title: 'Ação bloqueada',
        text: 'Seu grupo já possui um projeto cadastrado.',
      });
      return;
    }
    if (this.semGrupo) {
      Swal.fire({
        icon: 'warning',
        title: 'Não é possível criar projeto',
        text: 'Você precisa estar em um grupo para criar um projeto.',
      });
      return;
    }
    if (!this.formProjeto.valid) {
      this.formProjeto.markAllAsTouched();
      Swal.fire({
        icon: 'warning',
        title: 'Formulário inválido',
        text: 'Por favor, preencha todos os campos obrigatórios corretamente.',
      });
      return;
    }

    const projeto: Projeto = this.formProjeto.value;
    this.carregando = true;

    const acao =
      this.modoEdicao && this.idProjeto
        ? this.projetoService.update(this.idProjeto, projeto)
        : this.projetoService.save(projeto);

    acao.subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: this.modoEdicao
            ? 'Projeto Atualizado!'
            : 'Projeto Cadastrado!',
          text: this.modoEdicao
            ? 'As informações foram salvas.'
            : 'O projeto foi salvo com sucesso!',
        });
        this.modoEdicao
          ? this.router.navigate(['/visual-projeto'])
          : this.formProjeto.reset();
      },
      error: (err) => {
        this.carregando = false; // Importante destravar o botão se der erro
        Swal.fire({
          icon: 'error',
          title: 'Erro',
          text: err.error?.message || 'Erro desconhecido.',
        });
      },
    });
  }

  hasError(campo: string, erro: string): boolean {
    const controle = this.formProjeto.get(campo);
    if (!controle) return false;
    return controle.hasError(erro) && controle.touched;
  }

  voltar() {
    this.router.navigate(['/visual-projeto']);
  }
}
