import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

# SMTP Configuration
smtp_server = "SMTP.nitinspinners.com"  # Corrected the typo here
smtp_port = 587
username = "seigerk4@nitinspinners.com"
password = "sei@nsl123"

# Email Details
sender_email = "seigerk4@nitinspinners.com"
receiver_email = "pointpower1331@gmail.com"
subject = "Test Email"
body = "This is a test email sent from Python."

# Create Email Message
message = MIMEMultipart()
message["From"] = sender_email
message["To"] = receiver_email
message["Subject"] = subject
message.attach(MIMEText(body, "plain"))

# Sending Email
try:
    with smtplib.SMTP(smtp_server, smtp_port) as server:
        server.starttls()
        server.login(username, password)
        server.sendmail(sender_email, receiver_email, message.as_string())
        print("SUccessfully")
except Exception as e:
    print(f"Failed to send email: {e}")
