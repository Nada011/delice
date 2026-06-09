package Delice.example.Delice.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.Data;

@Data
public class AuthRequest {
	@JsonAlias("usernameOrEmail")
	private String matriculeOrEmail;
	private String password;
}

