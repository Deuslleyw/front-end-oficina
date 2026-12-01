import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { DashboardComponent } from './dashboard.component';
import { ClienteService } from '../../services/cliente.service';
import { VeiculoService } from '../../services/veiculo.service';
import { OrdemServicoService } from '../../services/ordem-servico.service';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  const clienteService = jasmine.createSpyObj('ClienteService', ['listar']);
  const veiculoService = jasmine.createSpyObj('VeiculoService', ['listar']);
  const ordemServicoService = jasmine.createSpyObj('OrdemServicoService', ['listar']);

  beforeEach(async () => {
    clienteService.listar.and.returnValue(of([]));
    veiculoService.listar.and.returnValue(of([]));
    ordemServicoService.listar.and.returnValue(of([]));
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        { provide: ClienteService, useValue: clienteService },
        { provide: VeiculoService, useValue: veiculoService },
        { provide: OrdemServicoService, useValue: ordemServicoService }
      ]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show the empty state when the API has no orders', () => {
    expect(fixture.nativeElement.textContent).toContain('Nenhuma ordem com data neste período');
  });
});
