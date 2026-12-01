import { Injectable } from '@angular/core';
import { API_BASE_URL } from './api-base-url';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Veiculo, VeiculoRequest } from '../models/veiculo';

@Injectable({
  providedIn: 'root'
})
export class VeiculoService {

  private apiUrl = `${API_BASE_URL}/veiculo`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Veiculo[]> {
    return this.http.get<Veiculo[]>(this.apiUrl);
  }

  buscarPorId(id: number): Observable<Veiculo> {
    return this.http.get<Veiculo>(`${this.apiUrl}/${id}`);
  }

  criar(veiculo: VeiculoRequest): Observable<Veiculo> {
    return this.http.post<Veiculo>(this.apiUrl, veiculo);
  }

  atualizar(id: number, veiculo: VeiculoRequest): Observable<Veiculo> {
    return this.http.put<Veiculo>(`${this.apiUrl}/${id}`, veiculo);
  }

  deletar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
