package Delice.example.Delice.dto;

import lombok.Data;

@Data
public class DeclarePanneRequest {
	private Long equipementId;
	private String type;
	private String description;
}
