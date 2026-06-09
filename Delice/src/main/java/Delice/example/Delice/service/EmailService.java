package Delice.example.Delice.service;

import java.util.concurrent.Executor;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

	private static final Logger log = LoggerFactory.getLogger(EmailService.class);

	private final JavaMailSender mailSender;
	private final Executor mailTaskExecutor;

	public EmailService(JavaMailSender mailSender,
			@Qualifier("mailTaskExecutor") Executor mailTaskExecutor) {
		this.mailSender = mailSender;
		this.mailTaskExecutor = mailTaskExecutor;
	}

	/**
	 * Enfile l'envoi sur un thread separe : l'appelant (ex. forgot-password HTTP) rend la main tout de suite,
	 * sans attendre la connexion SMTP ni Gmail.
	 */
	public void send(String to, String subject, String text) {
		mailTaskExecutor.execute(() -> sendBlocking(to, subject, text));
	}

	private void sendBlocking(String to, String subject, String text) {
		SimpleMailMessage message = new SimpleMailMessage();
		message.setTo(to);
		message.setSubject(subject);
		message.setText(text);
		try {
			mailSender.send(message);
		} catch (Exception ex) {
			log.warn("Echec envoi e-mail vers {} (sujet: {}): {}", to, subject, ex.toString());
		}
	}
}

