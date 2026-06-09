package Delice.example.Delice.security;

import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.List;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

	private final JwtService jwtService;

	public JwtAuthenticationFilter(JwtService jwtService) {
		this.jwtService = jwtService;
	}

	@Override
	protected void doFilterInternal(
			HttpServletRequest request,
			HttpServletResponse response,
			FilterChain filterChain
	) throws ServletException, IOException {

		String authHeader = request.getHeader("Authorization");

		// 1. Pas de token → on continue
		if (authHeader == null || !authHeader.startsWith("Bearer ")) {
			filterChain.doFilter(request, response);
			return;
		}

		// 2. Déjà authentifié → on évite double traitement
		if (SecurityContextHolder.getContext().getAuthentication() != null) {
			filterChain.doFilter(request, response);
			return;
		}

		try {

			String token = authHeader.substring(7);

			Claims claims = jwtService.parseValidatedClaims(token);

			// token invalide
			if (claims == null) {
				filterChain.doFilter(request, response);
				return;
			}

			String subject = jwtService.extractSubject(claims);

			if (subject != null) {

				List<SimpleGrantedAuthority> authorities =
						jwtService.extractRoles(claims).stream()
								.map(SimpleGrantedAuthority::new)
								.toList();

				UsernamePasswordAuthenticationToken authentication =
						new UsernamePasswordAuthenticationToken(
								subject,
								null,
								authorities
						);

				authentication.setDetails(
						new WebAuthenticationDetailsSource()
								.buildDetails(request)
				);

				SecurityContextHolder.getContext()
						.setAuthentication(authentication);
			}

		} catch (Exception ex) {
			// token corrompu / expiré → on ignore et on laisse Spring gérer
		}

		filterChain.doFilter(request, response);
	}
}