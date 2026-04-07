import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MdbModalModule, MdbModalRef, MdbModalService } from 'mdb-angular-ui-kit/modal';
import Swal from 'sweetalert2';

import { MentorService } from '../../../../services/mentores/mentores.service';
import { ProjetoService } from '../../../../services/projeto/projeto.service';
import { Projeto } from '../../../../models/projeto/projeto';
import { ProjetoDetalhesComponent } from '../../projeto-detalhes/projeto-detalhes.component';
import { NavbarTelasInternasComponent } from '../../../design/navbar-telas-internas/navbar-telas-internas.component';
import { SidebarComponent } from '../../../design/sidebar/sidebar.component';

@Component({
  selector: 'app-projetos-mentor',
  standalone: true,
  imports: [NavbarTelasInternasComponent, SidebarComponent, CommonModule, MdbModalModule, ProjetoDetalhesComponent],
  templateUrl: './projetos-mentor.component.html',
  styleUrl: './projetos-mentor.component.scss',
})
export class ProjetosMentorComponent implements OnInit {
  modalService = inject(MdbModalService);
  mentorService = inject(MentorService);
  projetoService = inject(ProjetoService);
  
  modalRef!: MdbModalRef<ProjetoDetalhesComponent>;
  projetos: Projeto[] = [];
  mentorId!: number;

  ngOnInit() {
    this.buscarMentor();
  }

  buscarMentor() {
    this.mentorService.getMyProfile().subscribe({
      next: (mentor) => {
        if (mentor.id) {
          this.mentorId = mentor.id;
          this.buscarProjetos();
        }
      },
      error: (erro) => Swal.fire('Erro', 'Perfil não encontrado', 'error'),
    });
  }

  buscarProjetos() {
    this.projetoService.findByMentor(this.mentorId).subscribe({
      next: (data) => {
        // Ordenação baseada no seu Enum StatusProjeto
        const ordem: any = { 
          'EM_APROVACAO': 1, 
          'ATIVO': 2, 
          'AGUARDANDO_AVALIACAO': 3, 
          'NAO_ACEITO': 4, 
          'ARQUIVADO': 5 
        };

        this.projetos = data.sort((a, b) => 
          (ordem[a.statusProjeto || ''] || 99) - (ordem[b.statusProjeto || ''] || 99)
        );
      },
      error: (err) => console.error(err),
    });
  }

  visualizarProjeto(projeto: Projeto) {
    this.modalRef = this.modalService.open(ProjetoDetalhesComponent, {
      data: { projeto },
      modalClass: 'modal-lg',
    });
  }

  aceitarProjeto(id: number) {
    // @ts-ignore - Método adicionado no service do backend
    this.projetoService.aceitarProjeto(id).subscribe({
      next: () => {
        Swal.fire('Sucesso!', 'Você aceitou a mentoria deste projeto.', 'success');
        this.buscarProjetos();
      },
      error: () => Swal.fire('Erro', 'Não foi possível aceitar o projeto.', 'error')
    });
  }

  async recusarProjeto(id: number) {
    const { value: justificativa } = await Swal.fire({
      title: 'Justificativa de Recusa',
      input: 'textarea',
      inputLabel: 'Informe o motivo da recusa:',
      inputPlaceholder: 'Digite aqui...',
      showCancelButton: true,
      confirmButtonText: 'Enviar Recusa',
      cancelButtonText: 'Cancelar',
      inputValidator: (value) => {
        if (!value) return 'A justificativa é obrigatória para recusar!';
        return null;
      }
    });

    if (justificativa) {
      // @ts-ignore - Método adicionado no service do backend
      this.projetoService.recusarProjeto(id, justificativa).subscribe({
        next: () => {
          Swal.fire('Projeto Recusado', 'O status foi alterado para Não Aceito.', 'info');
          this.buscarProjetos();
        },
        error: () => Swal.fire('Erro', 'Erro ao processar a recusa.', 'error')
      });
    }
  }
}