/* eslint-disable */

import { HttpClient, HttpContext, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { StrictHttpResponse } from '../../strict-http-response';
import { RequestBuilder } from '../../request-builder';

import { UtilisateurDto } from '../../models/utilisateur-dto';

export interface UpdateByMatricule$Params {
  matricule: string;
  body: UtilisateurDto;
}

export function updateByMatricule(
  http: HttpClient,
  rootUrl: string,
  params: UpdateByMatricule$Params,
  context?: HttpContext
): Observable<StrictHttpResponse<UtilisateurDto>> {
  const rb = new RequestBuilder(rootUrl, updateByMatricule.PATH, 'put');
  if (params) {
    rb.path('matricule', params.matricule, {});
    rb.body(params.body, 'application/json');
  }

  return http.request(rb.build({ responseType: 'json', accept: 'application/json', context })).pipe(
    filter((r: any): r is HttpResponse<any> => r instanceof HttpResponse),
    map((r: HttpResponse<any>) => r as StrictHttpResponse<UtilisateurDto>)
  );
}

updateByMatricule.PATH = '/api/users/matricule/{matricule}';
