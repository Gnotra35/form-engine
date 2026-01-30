package services

import (
	"fmt"
	"log"
	"net/smtp"
	"os"
)

type EmailService interface {
	SendWelcomeEmail(email, password, role string) error
	SendInvitationEmail(email, token, role string) error
	SendFormAssignmentEmail(email, formTitle, orgName, token string) error
}

type SMTPEmailService struct {
	Host        string
	Port        string
	User        string
	Password    string
	From        string
	FrontendURL string
}

func NewSMTPEmailService() EmailService {
	return &SMTPEmailService{
		Host:        os.Getenv("SMTP_HOST"),
		Port:        os.Getenv("SMTP_PORT"),
		User:        os.Getenv("SMTP_USER"),
		Password:    os.Getenv("SMTP_PASS"),
		From:        os.Getenv("SMTP_FROM"),
		FrontendURL: os.Getenv("FRONTEND_URL"),
	}
}

func (s *SMTPEmailService) SendWelcomeEmail(email, password, role string) error {
	subject := "Welcome to ID4U Manufacturing"
	loginURL := fmt.Sprintf("%s/login", s.FrontendURL)

	body := fmt.Sprintf(`
		<html>
		<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
			<div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; rounded: 8px;">
				<h2 style="color: #2563eb;">Welcome to ID4U!</h2>
				<p>Hello,</p>
				<p>Your <strong>%s</strong> account has been successfully created on our platform.</p>
				
				<div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; margin: 20px 0;">
					<p style="margin: 0;"><strong>Your Login Credentials:</strong></p>
					<p style="margin: 5px 0;">Email: %s</p>
					<p style="margin: 5px 0;">Password: %s</p>
				</div>

				<p>You can now log in to your specific portal to manage your details and view reports.</p>
				
				<div style="text-align: center; margin: 30px 0;">
					<a href="%s" style="background-color: #2563eb; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Login to Your Portal</a>
				</div>

				<p style="font-size: 0.9em; color: #666;">If you didn't request this account, please ignore this email.</p>
				<hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
				<p style="font-size: 0.8em; color: #999;">&copy; 2025 ID4U Manufacturing System. All rights reserved.</p>
			</div>
		</body>
		</html>
	`, role, email, password, loginURL)

	// Build the message
	mime := "MIME-version: 1.0;\nContent-Type: text/html; charset=\"UTF-8\";\n\n"
	msg := []byte(fmt.Sprintf("From: %s\r\nTo: %s\r\nSubject: %s\r\n%s%s", s.From, email, subject, mime, body))

	// Authenticate and Send
	auth := smtp.PlainAuth("", s.User, s.Password, s.Host)
	addr := fmt.Sprintf("%s:%s", s.Host, s.Port)

	// If it's a mock host, just log it
	if s.Host == "smtp.example.com" || s.User == "user@example.com" {
		log.Printf("[MOCK EMAIL] To: %s, Subject: %s, Body Snippet: Your %s account is ready.", email, subject, role)
		return nil
	}

	err := smtp.SendMail(addr, auth, s.From, []string{email}, msg)
	if err != nil {
		log.Printf("[ERROR] Failed to send email: %v", err)
		return err
	}

	return nil
}

func (s *SMTPEmailService) SendInvitationEmail(email, token, role string) error {
	subject := "Invitation to Join ID4U Manufacturing"
	registerURL := fmt.Sprintf("%s/register/vendor?token=%s", s.FrontendURL, token)

	body := fmt.Sprintf(`
		<html>
		<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
			<div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; rounded: 8px;">
				<h2 style="color: #2563eb;">You're Invited!</h2>
				<p>Hello,</p>
				<p>You have been invited to join the <strong>ID4U Manufacturing Platform</strong> as a <strong>%s</strong>.</p>
				
				<p>Please click the button below to complete your registration and set up your profile.</p>
				
				<div style="text-align: center; margin: 30px 0;">
					<a href="%s" style="background-color: #2563eb; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Complete Registration</a>
				</div>

				<p style="font-size: 0.9em; color: #666;">This invitation link will expire in 24 hours.</p>
				<hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
				<p style="font-size: 0.8em; color: #999;">&copy; 2025 ID4U Manufacturing System. All rights reserved.</p>
			</div>
		</body>
		</html>
	`, role, registerURL)

	mime := "MIME-version: 1.0;\nContent-Type: text/html; charset=\"UTF-8\";\n\n"
	msg := []byte(fmt.Sprintf("From: %s\r\nTo: %s\r\nSubject: %s\r\n%s%s", s.From, email, subject, mime, body))

	auth := smtp.PlainAuth("", s.User, s.Password, s.Host)
	addr := fmt.Sprintf("%s:%s", s.Host, s.Port)

	if s.Host == "smtp.example.com" || s.User == "user@example.com" || s.Host == "" {
		log.Printf("[MOCK INVITE] To: %s, Token: %s", email, token)
		return nil
	}

	err := smtp.SendMail(addr, auth, s.From, []string{email}, msg)
	if err != nil {
		log.Printf("[ERROR] Failed to send invitation: %v", err)
		return err
	}

	return nil
}

func (s *SMTPEmailService) SendFormAssignmentEmail(email, formTitle, orgName, token string) error {
	subject := fmt.Sprintf("Action Required: Form Assignment from %s", orgName)
	formURL := fmt.Sprintf("%s/p/%s", s.FrontendURL, token)

	body := fmt.Sprintf(`
		<html>
		<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
			<div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; rounded: 8px;">
				<h2 style="color: #2563eb;">New Form Assignment</h2>
				<p>Hello,</p>
				<p><strong>%s</strong> has assigned you a new form to complete: <strong>%s</strong>.</p>
				
				<p>Please click the button below to access and fill out the form securely. <strong>You will need to log in with your credentials</strong> to verify your identity.</p>
				
				<div style="text-align: center; margin: 30px 0;">
					<a href="%s" style="background-color: #2563eb; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Access Form</a>
				</div>

				<p style="font-size: 0.9em; color: #666;">If you don't have an account yet, you should have received a separate welcome email with your temporary password.</p>
				<hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
				<p style="font-size: 0.8em; color: #999;">&copy; 2025 Identity Flow System. All rights reserved.</p>
			</div>
		</body>
		</html>
	`, orgName, formTitle, formURL)

	mime := "MIME-version: 1.0;\nContent-Type: text/html; charset=\"UTF-8\";\n\n"
	msg := []byte(fmt.Sprintf("From: %s\r\nTo: %s\r\nSubject: %s\r\n%s%s", s.From, email, subject, mime, body))

	auth := smtp.PlainAuth("", s.User, s.Password, s.Host)
	addr := fmt.Sprintf("%s:%s", s.Host, s.Port)

	if s.Host == "smtp.example.com" || s.User == "user@example.com" || s.Host == "" {
		log.Printf("[MOCK FORM ASSIGNMENT] To: %s, Form: %s, Org: %s, Token: %s", email, formTitle, orgName, token)
		return nil
	}

	err := smtp.SendMail(addr, auth, s.From, []string{email}, msg)
	if err != nil {
		log.Printf("[ERROR] Failed to send form assignment email: %v", err)
		return err
	}

	return nil
}

type MockEmailService struct {
	FrontendURL string
}

func NewMockEmailService() EmailService {
	url := os.Getenv("FRONTEND_URL")
	if url == "" {
		url = "http://localhost:5173"
	}
	return &MockEmailService{FrontendURL: url}
}

func (s *MockEmailService) SendWelcomeEmail(email, password, role string) error {
	log.Printf("-----------------------------------------")
	log.Printf("MOCK EMAIL SENT TO: %s", email)
	log.Printf("SUBJECT: Welcome to ID4U Manufacturing")
	log.Printf("BODY: Hello! Your %s account has been created.", role)
	log.Printf("      Login with the following credentials:")
	log.Printf("      Email: %s", email)
	log.Printf("      Password: [MASKED]")
	log.Printf("-----------------------------------------")
	return nil
}

func (s *MockEmailService) SendInvitationEmail(email, token, role string) error {
	log.Printf("-----------------------------------------")
	log.Printf("MOCK INVITE SENT TO: %s", email)
	log.Printf("SUBJECT: Invitation to Join ID4U")
	log.Printf("BODY: You have been invited as a %s.", role)
	log.Printf("      Register here: %s/register/vendor?token=%s", s.FrontendURL, token)
	log.Printf("-----------------------------------------")
	return nil
}
func (s *MockEmailService) SendFormAssignmentEmail(email, formTitle, orgName, token string) error {
	log.Printf("-----------------------------------------")
	log.Printf("MOCK FORM ASSIGNMENT SENT TO: %s", email)
	log.Printf("SUBJECT: Action Required: Form Assignment from %s", orgName)
	log.Printf("BODY: You have been assigned the form: %s", formTitle)
	log.Printf("      Access here: %s/p/%s", s.FrontendURL, token)
	log.Printf("-----------------------------------------")
	return nil
}
