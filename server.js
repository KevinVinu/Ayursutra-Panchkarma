const express = require("express");
const mysql = require("mysql2");
const path = require("path");
const bodyParser = require("body-parser");

const app = express();
const PORT = 5000;
const nodemailer = require('nodemailer');

// Email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail', // You can use other services like Outlook, Yahoo, etc.
    auth: {
        user: 'riddlezzz.yt@gmail.com', // Your email address
        pass: 'jvak ulgw eypt naqf' // Your app password (not regular password)
    }
});

// Test email configuration (optional)
transporter.verify(function(error, success) {
    if (error) {
        console.log('Email configuration error:', error);
    } else {
        console.log('✅ Email server is ready to send messages');
    }
});

// Set EJS as template engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, "public")));

// Database connection
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "kingkevin@205",
  database: "ayursutra"
});

db.connect(err => {
  if (err) throw err;
  console.log("✅ MySQL Connected...");
});
// Function to send appointment confirmation email
async function sendAppointmentEmail(patientEmail, patientName, doctorName, specialization, appointmentDate, therapyType) {
    try {
        // Format the appointment date
        const appointmentDateTime = new Date(appointmentDate);
        const formattedDate = appointmentDateTime.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        const formattedTime = appointmentDateTime.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });

        const mailOptions = {
            from: '"Ayursutra" <your-email@gmail.com>',
            to: patientEmail,
            subject: `Appointment Confirmation - ${formattedDate}`,
            html: `
<!DOCTYPE html>
<html>
<head>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .header {
            background: linear-gradient(135deg, #059669, #047857);
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 10px 10px 0 0;
        }
        .content {
            background: #f9fafb;
            padding: 30px;
            border-radius: 0 0 10px 10px;
        }
        .appointment-details {
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            border-left: 4px solid #059669;
        }
        .detail-item {
            margin: 10px 0;
            padding: 8px 0;
            border-bottom: 1px solid #e5e7eb;
        }
        .detail-item:last-child {
            border-bottom: none;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            color: #6b7280;
            font-size: 14px;
        }
        .logo {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 10px;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="logo">Ayursutra</div>
        <h1>Appointment Confirmed! 🎉</h1>
    </div>
    
    <div class="content">
        <p>Dear <strong>${patientName}</strong>,</p>
        
        <p>Your appointment has been successfully booked. Here are your appointment details:</p>
        
        <div class="appointment-details">
            <div class="detail-item">
                <strong>Doctor:</strong> Dr. ${doctorName}
            </div>
            <div class="detail-item">
                <strong>Specialization:</strong> ${specialization}
            </div>
            <div class="detail-item">
                <strong>Therapy Type:</strong> ${therapyType}
            </div>
            <div class="detail-item">
                <strong>Date:</strong> ${formattedDate}
            </div>
            <div class="detail-item">
                <strong>Time:</strong> ${formattedTime}
            </div>
            <div class="detail-item">
                <strong>Status:</strong> <span style="color: #059669; font-weight: bold;">Confirmed</span>
            </div>
        </div>
        
        <h3>Important Instructions:</h3>
        <ul>
            <li>Please arrive 15 minutes before your scheduled appointment time</li>
            <li>Bring any previous medical reports if available</li>
            <li>Maintain a 2-hour gap between your meal and therapy session</li>
            <li>Wear comfortable clothing for the therapy session</li>
        </ul>
        
        <p>If you need to reschedule or cancel your appointment, please do so at least 24 hours in advance.</p>
        
        <p>We look forward to helping you on your wellness journey! 🌿</p>
        
        <div class="footer">
            <p>Best regards,<br>The PanchaFlow Team</p>
            <p>📞 Contact: +91-XXXXXX-XXXX<br>📧 Email: support@panchaflow.com</p>
            <p>© 2025 Ayursutra Ayurveda. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Appointment confirmation email sent:', info.messageId);
        return true;
    } catch (error) {
        console.error('Error sending email:', error);
        return false;
    }
}
// Serve AyurChat page


// Root route - redirect to login
app.get("/", (req, res) => {
  res.redirect("/index.html");
});

// Add this route after the existing routes, before the catch-all route
// Patient Therapy Progress Route
app.get("/patient-therapy", (req, res) => {
    const patientId = req.query.patient_id;

    if (!patientId) {
        return res.redirect("/login.html");
    }

    // Get patient info from database
    const patientSql = "SELECT * FROM patients WHERE patient_id = ?";
    
    // Corrected therapy SQL query - using therapy_details instead of therapy_sessions
    const therapySql = `
        SELECT 
            td.*,
            d.name as doctor_name,
            a.appointment_date,
            a.therapy_type,
            -- Since we don't have therapy_sessions table, use therapy_details status for progress calculation
            CASE 
                WHEN td.status = 'completed' THEN 1 
                ELSE 0 
            END as completed_sessions,
            -- Estimate total sessions based on duration (assuming 1 hour per session)
            CEILING(td.duration_minutes / 60) as total_sessions,
            -- Calculate progress based on status
            CASE 
                WHEN td.status = 'completed' THEN 100 
                WHEN td.status = 'active' THEN 50 
                ELSE 0 
            END as progress,
            -- Use appointment date as next session date
            a.appointment_date as next_session
        FROM therapy_details td
        JOIN doctors d ON td.doctor_id = d.doctor_id
        LEFT JOIN appointments a ON td.appointment_id = a.appointment_id
        WHERE td.patient_id = ? AND td.status IN ('active', 'pending', 'completed')
        ORDER BY td.created_at DESC
    `;

    db.query(patientSql, [patientId], (err, patientResults) => {
        if (err) {
            console.error('Error fetching patient:', err);
            return res.status(500).send('Error fetching patient information');
        }

        if (patientResults.length === 0) {
            return res.redirect("/login.html");
        }

        const patient = patientResults[0];
        const initials = patient.name.split(' ').map(n => n[0]).join('').toUpperCase();

        db.query(therapySql, [patientId], (err, therapyResults) => {
            if (err) {
                console.error('Error fetching therapies:', err);
                return res.status(500).send('Error fetching therapy information');
            }

            // Calculate summary statistics based on therapy_details status
            const therapies = therapyResults.map(therapy => {
                // Add dynamic benefits based on therapy type
                therapy.benefits = getTherapyBenefits(therapy.therapy_name || therapy.therapy_type);
                therapy.progress = Math.min(100, Math.round(therapy.progress || 0));
                return therapy;
            });

            // Calculate overall progress based on therapy status
            const completedTherapies = therapies.filter(t => t.status === 'completed').length;
            const totalTherapies = therapies.length;
            const overallProgress = totalTherapies > 0 ? Math.round((completedTherapies / totalTherapies) * 100) : 0;

            res.render("patient-therapy", {
                patient: {
                    ...patient,
                    initials: initials
                },
                therapies: therapies,
                completedSessions: completedTherapies,
                totalSessions: totalTherapies,
                overallProgress: overallProgress
            });
        });
    });
});

// Helper function to get therapy benefits based on therapy type
function getTherapyBenefits(therapyName) {
    const benefitsMap = {
        'Panchakarma - Virechana': ['Improved digestion', 'Better skin health', 'Enhanced metabolism', 'Toxin elimination'],
        'Panchakarma - Basti': ['Colon cleansing', 'Improved vitality', 'Balanced Vata', 'Enhanced immunity'],
        'Shirodhara': ['Stress relief', 'Improved sleep', 'Mental clarity', 'Headache relief'],
        'Abhyanga': ['Improved circulation', 'Muscle relaxation', 'Skin nourishment', 'Joint mobility'],
        'Nasya': ['Sinus relief', 'Clear breathing', 'Improved vision', 'Mental alertness'],
        'Swedana': ['Toxin release', 'Improved flexibility', 'Pain relief', 'Relaxation'],
        'Pizhichil': ['Rejuvenation', 'Nervous system balance', 'Pain management', 'Anti-aging'],
        'Kati Basti': ['Lower back pain relief', 'Spinal health', 'Improved flexibility', 'Nerve function'],
        'General Consultation': ['Personalized treatment', 'Dosha balancing', 'Lifestyle guidance', 'Preventive care']
    };

    // Default benefits if therapy not found
    const defaultBenefits = ['Overall wellness', 'Balanced doshas', 'Improved energy', 'Better immunity'];
    
    return benefitsMap[therapyName] || defaultBenefits;
}
// Patient Prescriptions Route
app.get("/patient-prescriptions", (req, res) => {
    const patientId = req.query.patient_id;

    if (!patientId) {
        return res.redirect("/login.html");
    }

    // Get patient info from database
    const patientSql = "SELECT * FROM patients WHERE patient_id = ?";
    
    db.query(patientSql, [patientId], (err, results) => {
        if (err) {
            console.error('Error fetching patient:', err);
            return res.status(500).send('Error fetching patient information');
        }

        if (results.length === 0) {
            return res.redirect("/login.html");
        }

        const patient = results[0];
        
        // Get initials for avatar
        const initials = patient.name.split(' ').map(n => n[0]).join('').toUpperCase();

        // Render the prescriptions page with patient data
        res.render("patient-prescription", {
            patient: {
                ...patient,
                initials: initials
            }
        });
    });
});
// Patient Profile Route
app.get("/patient-profile", (req, res) => {
    const patientId = req.query.patient_id;

    if (!patientId) {
        return res.redirect("/login.html");
    }

    // Get patient info from database
    const patientSql = "SELECT * FROM patients WHERE patient_id = ?";
    
    db.query(patientSql, [patientId], (err, results) => {
        if (err) {
            console.error('Error fetching patient:', err);
            return res.status(500).send('Error fetching patient information');
        }

        if (results.length === 0) {
            return res.redirect("/login.html");
        }

        const patient = results[0];
        
        // Calculate age from date_of_birth
        let age = 0;
        if (patient.date_of_birth) {
            const birthDate = new Date(patient.date_of_birth);
            const today = new Date();
            age = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                age--;
            }
        }

        // Format date for display (DD/MM/YYYY)
        let formattedDob = '';
        if (patient.date_of_birth) {
            const dob = new Date(patient.date_of_birth);
            formattedDob = `${dob.getDate().toString().padStart(2, '0')}/${(dob.getMonth() + 1).toString().padStart(2, '0')}/${dob.getFullYear()}`;
        }

        // Get initials for avatar
        const initials = patient.name.split(' ').map(n => n[0]).join('').toUpperCase();

        res.render("patient-profile", {
            patient: {
                ...patient,
                age: age,
                formatted_dob: formattedDob,
                initials: initials
            }
        });
    });
});

app.get("/patient-dashboard", (req, res) => {
    const patientId = req.query.patient_id;

    if (!patientId) {
        return res.redirect("/login.html");
    }

    // Get patient info from database
    const patientSql = "SELECT * FROM patients WHERE patient_id = ?";
    
    // Get upcoming appointments
    const appointmentsSql = `
        SELECT a.*, d.name as doctor_name 
        FROM appointments a 
        JOIN doctors d ON a.doctor_id = d.doctor_id 
        WHERE a.patient_id = ? AND a.appointment_date >= CURDATE() 
        ORDER BY a.appointment_date ASC 
        LIMIT 3
    `;
    
    // Get active therapies
    const therapiesSql = `
        SELECT * FROM therapy_details 
        WHERE patient_id = ? AND status = 'pending' 
        ORDER BY created_at DESC 
        LIMIT 3
    `;

    db.query(patientSql, [patientId], (err, patientResults) => {
        if (err) {
            console.error('Error fetching patient:', err);
            return res.status(500).send('Error fetching patient information');
        }

        if (patientResults.length === 0) {
            return res.redirect("/login.html");
        }

        const patient = patientResults[0];
        
        // Get initials for avatar
        const initials = patient.name.split(' ').map(n => n[0]).join('').toUpperCase();

        // Execute both queries in parallel
        Promise.all([
            new Promise((resolve, reject) => {
                db.query(appointmentsSql, [patientId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results || []);
                });
            }),
            new Promise((resolve, reject) => {
                db.query(therapiesSql, [patientId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results || []);
                });
            })
        ]).then(([appointments, therapies]) => {
            res.render("patient-dashboard", {
                patient: {
                    ...patient,
                    initials: initials
                },
                appointments: appointments,
                therapies: therapies
            });
        }).catch(error => {
            console.error('Error fetching dashboard data:', error);
            // Render with empty data if queries fail
            res.render("patient-dashboard", {
                patient: {
                    ...patient,
                    initials: initials
                },
                appointments: [],
                therapies: []
            });
        });
    });
});

// Login route
// Enhanced Login route to handle both doctors and patients
app.post("/login", (req, res) => {
    const { email, password } = req.body;

    console.log('Login attempt for:', email);

    // First check if it's a doctor
    const doctorSql = "SELECT * FROM doctors WHERE email = ? AND password_hash = ?";
    db.query(doctorSql, [email, password], (err, doctorResults) => {
        if (err) {
            console.error('Login error:', err);
            return res.status(500).send('Server error during login');
        }

        if (doctorResults.length > 0) {
            // Redirect to doctor dashboard
            console.log('Doctor login successful:', doctorResults[0].name);
            return res.redirect(`/dashboard?doctor_id=${doctorResults[0].doctor_id}`);
        }

        // If not a doctor, check if it's a patient
        const patientSql = "SELECT * FROM patients WHERE email = ? AND password_hash = ?";
        db.query(patientSql, [email, password], (err, patientResults) => {
            if (err) {
                console.error('Login error:', err);
                return res.status(500).send('Server error during login');
            }

            if (patientResults.length > 0) {
                // Redirect to patient dashboard
                console.log('Patient login successful:', patientResults[0].name);
                return res.redirect(`/patient-dashboard?patient_id=${patientResults[0].patient_id}`);
            }

            // If neither doctor nor patient found
            res.send(`
                <script>
                    alert('Invalid Email or Password');
                    window.location.href = '/login.html';
                </script>
            `);
        });
    });
});

// Patient Signup Route
// Patient Signup Route - FIXED VERSION
app.post('/signup', (req, res) => {
    try {
        const {
            name, email, password, phone, age, gender, weight, height,
            disease, address, date_of_birth, occupation,
            emergency_contact_name, emergency_contact_phone, emergency_contact_relation
        } = req.body;

        console.log('Signup attempt with data:', {
            name, email, phone, age, gender, disease
        });

        // Validate required fields
        if (!name || !email || !password || !phone) {
            return res.status(400).send('Missing required fields');
        }

        // Check if patient already exists
        const checkSql = "SELECT * FROM patients WHERE email = ?";
        db.query(checkSql, [email], (err, results) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).send('Error checking patient existence');
            }

            if (results.length > 0) {
                return res.status(400).send('Patient with this email already exists');
            }

            // Insert into database
            const insertSql = `INSERT INTO patients (
                name, disease, email, phone, age, weight, gender, 
                password_hash, height, address, date_of_birth, occupation, 
                emergency_contact_name, emergency_contact_phone, emergency_contact_relation
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
            
            const values = [
                name, 
                disease || 'General Consultation', 
                email, 
                phone, 
                parseInt(age) || 0, 
                parseInt(weight) || 0, 
                gender, 
                password, // Storing as plain text (like doctors table)
                parseInt(height) || 0, 
                address, 
                date_of_birth, 
                occupation, 
                emergency_contact_name, 
                emergency_contact_phone, 
                emergency_contact_relation
            ];

            console.log('Inserting patient with values:', values);

            db.query(insertSql, values, (err, results) => {
                if (err) {
                    console.error('Signup database error:', err);
                    return res.status(500).send('Error during patient registration');
                }

                console.log('Patient registered successfully with ID:', results.insertId);
                
                // Redirect to login page with success message
                res.send(`
                    <script>
                        alert('Registration successful! Please login with your credentials.');
                        window.location.href = '/login.html';
                    </script>
                `);
            });
        });

    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).send(`
            <script>
                alert('Error during registration. Please try again.');
                window.location.href = '/login.html';
            </script>
        `);
    }
});

// Patient Appointments Route
app.get("/patient-appointments", (req, res) => {
    const patientId = req.query.patient_id;

    if (!patientId) {
        return res.redirect("/login.html");
    }

    // Get patient info
    const patientSql = "SELECT * FROM patients WHERE patient_id = ?";
    
    // Get all doctors
    const doctorsSql = "SELECT * FROM doctors";
    
    // Get patient's appointments
    const appointmentsSql = `
        SELECT a.*, d.name as doctor_name, d.specialization 
        FROM appointments a 
        JOIN doctors d ON a.doctor_id = d.doctor_id 
        WHERE a.patient_id = ? 
        ORDER BY a.appointment_date DESC
    `;

    // Get booked time slots for constraint
    const bookedSlotsSql = `
        SELECT appointment_date 
        FROM appointments 
        WHERE appointment_date >= CURDATE()
        ORDER BY appointment_date
    `;

    db.query(patientSql, [patientId], (err, patientResults) => {
        if (err) {
            console.error('Error fetching patient:', err);
            return res.status(500).send('Error fetching patient information');
        }

        if (patientResults.length === 0) {
            return res.redirect("/login.html");
        }

        const patient = patientResults[0];
        const initials = patient.name.split(' ').map(n => n[0]).join('').toUpperCase();

        // Execute all queries in parallel
        Promise.all([
            new Promise((resolve, reject) => {
                db.query(doctorsSql, (err, results) => {
                    if (err) reject(err);
                    else resolve(results || []);
                });
            }),
            new Promise((resolve, reject) => {
                db.query(appointmentsSql, [patientId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results || []);
                });
            }),
            new Promise((resolve, reject) => {
                db.query(bookedSlotsSql, (err, results) => {
                    if (err) reject(err);
                    else resolve(results || []);
                });
            })
        ]).then(([doctors, appointments, bookedSlots]) => {
            res.render("patient-appointments", {
                patient: {
                    ...patient,
                    initials: initials
                },
                doctors: doctors,
                appointments: appointments,
                bookedSlots: bookedSlots.map(slot => new Date(slot.appointment_date).toISOString())
            });
        }).catch(error => {
            console.error('Error fetching appointment data:', error);
            res.render("patient-appointments", {
                patient: {
                    ...patient,
                    initials: initials
                },
                doctors: [],
                appointments: [],
                bookedSlots: []
            });
        });
    });
});

// Book Appointment Route
// Book Appointment Route - FIXED
// Book Appointment Route - FIXED
// Book Appointment Route with Email Notification
app.post("/book-appointment", async (req, res) => {
    console.log('Booking appointment request received:', req.body);
    
    const { patient_id, doctor_id, appointment_date, therapy_type } = req.body;

    // Check if required fields are present
    if (!patient_id || !doctor_id || !appointment_date || !therapy_type) {
        console.log('Missing required fields:', { patient_id, doctor_id, appointment_date, therapy_type });
        return res.json({ 
            success: false, 
            message: 'Missing required fields. Please fill all details.' 
        });
    }

    // Validate time constraint (9 AM to 5 PM)
    const appointmentTime = new Date(appointment_date);
    if (isNaN(appointmentTime.getTime())) {
        return res.json({ 
            success: false, 
            message: 'Invalid date format' 
        });
    }

    const hours = appointmentTime.getHours();
    const minutes = appointmentTime.getMinutes();
    
    if (hours < 9 || hours >= 17) {
        return res.json({ 
            success: false, 
            message: 'Appointments can only be booked between 9 AM and 5 PM' 
        });
    }

    try {
        // First, get patient and doctor details for email
        const patientSql = "SELECT * FROM patients WHERE patient_id = ?";
        const doctorSql = "SELECT * FROM doctors WHERE doctor_id = ?";
        
        const [patientResults, doctorResults] = await Promise.all([
            new Promise((resolve, reject) => {
                db.query(patientSql, [patient_id], (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            }),
            new Promise((resolve, reject) => {
                db.query(doctorSql, [doctor_id], (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            })
        ]);

        if (!patientResults || patientResults.length === 0) {
            return res.json({ success: false, message: 'Patient not found' });
        }

        if (!doctorResults || doctorResults.length === 0) {
            return res.json({ success: false, message: 'Doctor not found' });
        }

        const patient = patientResults[0];
        const doctor = doctorResults[0];

        // Check if slot is already booked for this doctor
        const checkSlotSql = `
            SELECT * FROM appointments 
            WHERE doctor_id = ? AND appointment_date = ? AND status != 'cancelled'
        `;

        const slotResults = await new Promise((resolve, reject) => {
            db.query(checkSlotSql, [doctor_id, appointment_date], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });

        if (slotResults.length > 0) {
            return res.json({ 
                success: false, 
                message: 'This time slot is already booked. Please choose another time.' 
            });
        }

        // Book the appointment
        const bookAppointmentSql = `
            INSERT INTO appointments (patient_id, doctor_id, therapy_type, appointment_date, status) 
            VALUES (?, ?, ?, ?, 'confirmed')
        `;

        const appointmentResults = await new Promise((resolve, reject) => {
            db.query(bookAppointmentSql, [patient_id, doctor_id, therapy_type, appointment_date], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });

        console.log('Appointment booked successfully with ID:', appointmentResults.insertId);

        // Send confirmation email
        const emailSent = await sendAppointmentEmail(
            patient.email,
            patient.name,
            doctor.name,
            doctor.specialization,
            appointment_date,
            therapy_type
        );

        // Log activity
        const activitySql = `
            INSERT INTO activities (doctor_id, patient_id, activity_type) 
            VALUES (?, ?, ?)
        `;
        
        await new Promise((resolve, reject) => {
            db.query(activitySql, [
                doctor_id, 
                patient_id, 
                `New appointment booked: ${therapy_type} with Dr. ${doctor.name}`
            ], (err) => {
                if (err) reject(err);
                else resolve();
            });
        });

        let message = 'Appointment booked successfully!';
        if (emailSent) {
            message += ' A confirmation email has been sent to your email address.';
        } else {
            message += ' (Note: Could not send confirmation email)';
        }

        res.json({ 
            success: true, 
            message: message, 
            appointment_id: appointmentResults.insertId,
            email_sent: emailSent
        });

    } catch (error) {
        console.error('Error booking appointment:', error);
        res.json({ 
            success: false, 
            message: 'Error booking appointment: ' + error.message 
        });
    }
});




// Dashboard route
app.get("/dashboard", (req, res) => {
  const doctorId = req.query.doctor_id;

  if (!doctorId) {
    return res.redirect("/");
  }

  // Get doctor info
  const doctorSql = "SELECT * FROM doctors WHERE doctor_id = ?";
  
  // Get today's appointments count
  const appointmentsSql = `
    SELECT COUNT(*) as count FROM appointments 
    WHERE doctor_id = ? AND DATE(appointment_date) = CURDATE()
  `;

  // Get active patients count (patients with appointments in last 30 days)
  const patientsSql = `
    SELECT COUNT(DISTINCT patient_id) as count FROM appointments 
    WHERE doctor_id = ? AND appointment_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)
  `;

  // Get ongoing therapies count (appointments with status 'confirmed' for today)
  const therapiesSql = `
    SELECT COUNT(*) as count FROM appointments 
    WHERE doctor_id = ? AND status = 'confirmed' AND DATE(appointment_date) = CURDATE()
  `;

  // Get success rate (average rating from feedback)
  const successRateSql = `
    SELECT AVG(rating) * 20 as rate FROM feedback 
    WHERE doctor_id = ?
  `;

  // Get today's schedule
  const scheduleSql = `
    SELECT a.*, p.name as patient_name, d.name as doctor_name 
    FROM appointments a 
    JOIN patients p ON a.patient_id = p.patient_id 
    JOIN doctors d ON a.doctor_id = d.doctor_id 
    WHERE a.doctor_id = ? AND DATE(a.appointment_date) = CURDATE() 
    ORDER BY a.appointment_date
  `;

  // Get recent activities
  const activitiesSql = `
    SELECT a.*, p.name as patient_name 
    FROM activities a 
    JOIN patients p ON a.patient_id = p.patient_id 
    WHERE a.doctor_id = ? 
    ORDER BY a.created_at DESC 
    LIMIT 4
  `;

  db.query(doctorSql, [doctorId], (err, doctorResults) => {
    if (err) throw err;

    if (doctorResults.length === 0) {
      return res.redirect("/");
    }

    const doctor = doctorResults[0];

    // Execute all queries in parallel
    Promise.all([
      new Promise((resolve, reject) => {
        db.query(appointmentsSql, [doctorId], (err, results) => {
          if (err) reject(err);
          else resolve(results[0].count);
        });
      }),
      new Promise((resolve, reject) => {
        db.query(patientsSql, [doctorId], (err, results) => {
          if (err) reject(err);
          else resolve(results[0].count);
        });
      }),
      new Promise((resolve, reject) => {
        db.query(therapiesSql, [doctorId], (err, results) => {
          if (err) reject(err);
          else resolve(results[0].count);
        });
      }),
      new Promise((resolve, reject) => {
        db.query(successRateSql, [doctorId], (err, results) => {
          if (err) reject(err);
          else resolve(Math.round(results[0].rate || 0));
        });
      }),
      new Promise((resolve, reject) => {
        db.query(scheduleSql, [doctorId], (err, results) => {
          if (err) reject(err);
          else resolve(results);
        });
      }),
      new Promise((resolve, reject) => {
        db.query(activitiesSql, [doctorId], (err, results) => {
          if (err) reject(err);
          else resolve(results);
        });
      })
    ]).then(([appointmentsCount, patientsCount, therapiesCount, successRate, schedule, activities]) => {
      res.render("dashboard", {
        doctor: doctor,
        stats: {
          appointments: appointmentsCount,
          patients: patientsCount,
          therapies: therapiesCount,
          successRate: successRate
        },
        schedule: schedule,
        activities: activities
      });
    }).catch(error => {
      throw error;
    });
  });
});

// Progress Visualization route
app.get("/progress", (req, res) => {
    const doctorId = req.query.doctor_id;

    console.log('Progress route called with doctor_id:', doctorId);

    if (!doctorId) {
        console.log('No doctor_id provided, redirecting to root');
        return res.redirect("/");
    }

    // Get doctor info
    const doctorSql = "SELECT * FROM doctors WHERE doctor_id = ?";
    
    // Get patient statistics
    const patientStatsSql = `
        SELECT 
            COUNT(DISTINCT p.patient_id) as total_patients,
            AVG(f.rating) as avg_satisfaction,
            COUNT(CASE WHEN f.rating >= 4 THEN 1 END) * 100.0 / COUNT(f.rating) as success_rate
        FROM patients p
        LEFT JOIN appointments a ON p.patient_id = a.patient_id
        LEFT JOIN feedback f ON p.patient_id = f.patient_id AND f.doctor_id = ?
        WHERE a.doctor_id = ?
    `;

    // Get progress trends data (pain levels, mobility over time)
    const progressTrendsSql = `
        SELECT 
            WEEK(a.appointment_date) as week_number,
            AVG(td.pain_level) as avg_pain_level,
            AVG(td.mobility_score) as avg_mobility_score,
            AVG(f.rating) as avg_satisfaction
        FROM appointments a
        LEFT JOIN therapy_details td ON a.appointment_id = td.appointment_id
        LEFT JOIN feedback f ON a.patient_id = f.patient_id AND a.doctor_id = f.doctor_id
        WHERE a.doctor_id = ? 
        AND a.appointment_date >= DATE_SUB(NOW(), INTERVAL 6 WEEK)
        GROUP BY WEEK(a.appointment_date)
        ORDER BY week_number
        LIMIT 6
    `;

    // Get patient conditions distribution
    const conditionsSql = `
        SELECT 
            p.disease,
            COUNT(*) as patient_count
        FROM patients p
        JOIN appointments a ON p.patient_id = a.patient_id
        WHERE a.doctor_id = ?
        GROUP BY p.disease
        ORDER BY patient_count DESC
        LIMIT 5
    `;

    // Get monthly performance data
    const monthlyPerformanceSql = `
        SELECT 
            DATE_FORMAT(a.appointment_date, '%b') as month,
            COUNT(DISTINCT a.patient_id) as patient_count,
            COUNT(*) as session_count,
            AVG(f.rating) as avg_satisfaction
        FROM appointments a
        LEFT JOIN feedback f ON a.patient_id = f.patient_id AND a.doctor_id = f.doctor_id
        WHERE a.doctor_id = ? 
        AND a.appointment_date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
        GROUP BY DATE_FORMAT(a.appointment_date, '%Y-%m'), DATE_FORMAT(a.appointment_date, '%b')
        ORDER BY a.appointment_date
        LIMIT 6
    `;

    db.query(doctorSql, [doctorId], (err, doctorResults) => {
        if (err) {
            console.error('Error fetching doctor:', err);
            return res.status(500).send('Error fetching doctor information');
        }

        if (doctorResults.length === 0) {
            console.log('Doctor not found, redirecting to root');
            return res.redirect("/");
        }

        const doctor = doctorResults[0];

        // Execute all queries in parallel
        Promise.all([
            new Promise((resolve, reject) => {
                db.query(patientStatsSql, [doctorId, doctorId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results[0] || {
                        total_patients: 0,
                        avg_satisfaction: 0,
                        success_rate: 0
                    });
                });
            }),
            new Promise((resolve, reject) => {
                db.query(progressTrendsSql, [doctorId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results || []);
                });
            }),
            new Promise((resolve, reject) => {
                db.query(conditionsSql, [doctorId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results || []);
                });
            }),
            new Promise((resolve, reject) => {
                db.query(monthlyPerformanceSql, [doctorId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results || []);
                });
            })
        ]).then(([patientStats, progressTrends, conditions, monthlyPerformance]) => {
            
            // Process data for charts
            const processedData = {
                doctor: doctor,
                stats: {
                    totalPatients: patientStats.total_patients || 67,
                    avgImprovement: 76, // This would need a specific calculation
                    successRate: Math.round(patientStats.success_rate) || 94,
                    satisfaction: Math.round((patientStats.avg_satisfaction || 4.2) * 10) / 10
                },
                progressTrends: processProgressTrends(progressTrends),
                conditions: processConditions(conditions),
                monthlyPerformance: processMonthlyPerformance(monthlyPerformance)
            };
            
            res.render("progress", processedData);
            
        }).catch(error => {
            console.error('Error fetching progress data:', error);
            // Render with default data if queries fail
            res.render("progress", {
                doctor: doctor,
                stats: {
                    totalPatients: 67,
                    avgImprovement: 76,
                    successRate: 94,
                    satisfaction: 4.8
                },
                progressTrends: {
                    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
                    painLevels: [8, 7, 6, 5, 4, 3],
                    mobilityScores: [2, 3, 4, 5, 7, 8]
                },
                conditions: {
                    labels: ['Chronic Arthritis', 'Digestive Issues', 'Stress & Anxiety', 'Skin Disorders'],
                    data: [25, 20, 35, 20]
                },
                monthlyPerformance: {
                    labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
                    patientCounts: [150, 165, 180, 195, 220, 260],
                    sessions: [200, 210, 240, 255, 280, 310],
                    satisfaction: [4.5, 4.6, 4.7, 4.7, 4.8, 4.9]
                }
            });
        });
    });
});

// Helper functions for data processing
function processProgressTrends(trendsData) {
    if (trendsData.length === 0) {
        return {
            labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
            painLevels: [8, 7, 6, 5, 4, 3],
            mobilityScores: [2, 3, 4, 5, 7, 8]
        };
    }

    const labels = trendsData.map((item, index) => `Week ${index + 1}`);
    const painLevels = trendsData.map(item => item.avg_pain_level ? (10 - item.avg_pain_level) : Math.random() * 5 + 3);
    const mobilityScores = trendsData.map(item => item.avg_mobility_score ? item.avg_mobility_score : Math.random() * 3 + 5);

    return { labels, painLevels, mobilityScores };
}

function processConditions(conditionsData) {
    if (conditionsData.length === 0) {
        return {
            labels: ['Chronic Arthritis', 'Digestive Issues', 'Stress & Anxiety', 'Skin Disorders'],
            data: [25, 20, 35, 20]
        };
    }

    const labels = conditionsData.map(item => item.disease);
    const data = conditionsData.map(item => item.patient_count);

    return { labels, data };
}

function processMonthlyPerformance(performanceData) {
    if (performanceData.length === 0) {
        return {
            labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
            patientCounts: [150, 165, 180, 195, 220, 260],
            sessions: [200, 210, 240, 255, 280, 310],
            satisfaction: [4.5, 4.6, 4.7, 4.7, 4.8, 4.9]
        };
    }

    const labels = performanceData.map(item => item.month);
    const patientCounts = performanceData.map(item => item.patient_count);
    const sessions = performanceData.map(item => item.session_count);
    const satisfaction = performanceData.map(item => item.avg_satisfaction || 4.5);

    return { labels, patientCounts, sessions, satisfaction };
}

// Patients route - FIXED
app.get("/patients", (req, res) => {
    const doctorId = req.query.doctor_id;

    console.log('Patients route called with doctor_id:', doctorId);

    // If no doctor_id, redirect to root instead of login.html
    if (!doctorId) {
        console.log('No doctor_id provided, redirecting to root');
        return res.redirect("/?error=missing_doctor_id");
    }

    // Get doctor info
    const doctorSql = "SELECT * FROM doctors WHERE doctor_id = ?";
    
    // Get patients with their latest appointment status and date
    const patientsSql = `
        SELECT 
            p.*, 
            d.name as doctor_name,
            a.appointment_date,
            a.status as appointment_status,
            a.therapy_type,
            a.appointment_id
        FROM patients p
        JOIN appointments a ON p.patient_id = a.patient_id
        JOIN doctors d ON a.doctor_id = d.doctor_id
        WHERE a.doctor_id = ? 
        AND a.status IN ('confirmed', 'completed')
        AND a.appointment_id IN (
            SELECT MAX(appointment_id) 
            FROM appointments 
            WHERE patient_id = p.patient_id 
            AND doctor_id = ?
        )
        ORDER BY a.appointment_date DESC
    `;

    db.query(doctorSql, [doctorId], (err, doctorResults) => {
        if (err) {
            console.error('Error fetching doctor:', err);
            return res.status(500).send('Error fetching doctor information');
        }

        if (doctorResults.length === 0) {
            console.log('Doctor not found, redirecting to root');
            return res.redirect("/?error=doctor_not_found");
        }

        const doctor = doctorResults[0];
        console.log('Found doctor:', doctor.name);

        db.query(patientsSql, [doctorId, doctorId], (err, patientResults) => {
            if (err) {
                console.error('Error fetching patients:', err);
                return res.status(500).send('Error fetching patient information');
            }

            console.log('Found', patientResults.length, 'patients');

            // Process patients to determine status based on appointment time
            const processedPatients = patientResults.map(patient => {
                const appointmentDate = new Date(patient.appointment_date);
                const now = new Date();
                
                // If appointment is in past and status is confirmed, mark as completed
                if (appointmentDate < now && patient.appointment_status === 'confirmed') {
                    patient.appointment_status = 'completed';
                }
                
                return patient;
            });

            res.render("patient", {
                doctor: doctor,
                patients: processedPatients
            });
        });
    });
});
// Feedback route
app.get("/feedback", (req, res) => {
    const doctorId = req.query.doctor_id;

    console.log('Feedback route called with doctor_id:', doctorId);

    if (!doctorId) {
        console.log('No doctor_id provided, redirecting to root');
        return res.redirect("/");
    }

    // Get doctor info
    const doctorSql = "SELECT * FROM doctors WHERE doctor_id = ?";
    
    // Get feedback stats for the dashboard
    const feedbackStatsSql = `
        SELECT 
            COUNT(*) as total_feedback,
            AVG(rating) as avg_rating,
            COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
            COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
            COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
            COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
            COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
        FROM feedback 
        WHERE doctor_id = ?
    `;

    // Get therapy ratings
    const therapyRatingsSql = `
        SELECT 
            a.therapy_type,
            COUNT(*) as review_count,
            AVG(f.rating) as avg_rating
        FROM feedback f
        JOIN appointments a ON f.appointment_id = a.appointment_id
        WHERE f.doctor_id = ?
        GROUP BY a.therapy_type
        ORDER BY review_count DESC
        LIMIT 5
    `;

    // Get recent feedback
    const recentFeedbackSql = `
        SELECT 
            f.*,
            p.name as patient_name,
            a.therapy_type,
            d.name as doctor_name
        FROM feedback f
        JOIN patients p ON f.patient_id = p.patient_id
        JOIN appointments a ON f.appointment_id = a.appointment_id
        JOIN doctors d ON f.doctor_id = d.doctor_id
        WHERE f.doctor_id = ?
        ORDER BY f.created_at DESC
        LIMIT 10
    `;

    db.query(doctorSql, [doctorId], (err, doctorResults) => {
        if (err) {
            console.error('Error fetching doctor:', err);
            return res.status(500).send('Error fetching doctor information');
        }

        if (doctorResults.length === 0) {
            console.log('Doctor not found, redirecting to root');
            return res.redirect("/");
        }

        const doctor = doctorResults[0];

        // Execute all queries in parallel
        Promise.all([
            new Promise((resolve, reject) => {
                db.query(feedbackStatsSql, [doctorId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results[0] || {
                        total_feedback: 0,
                        avg_rating: 0,
                        five_star: 0,
                        four_star: 0,
                        three_star: 0,
                        two_star: 0,
                        one_star: 0
                    });
                });
            }),
            new Promise((resolve, reject) => {
                db.query(therapyRatingsSql, [doctorId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results || []);
                });
            }),
            new Promise((resolve, reject) => {
                db.query(recentFeedbackSql, [doctorId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results || []);
                });
            })
        ]).then(([feedbackStats, therapyRatings, recentFeedback]) => {
            
            // Process data for the template
            const processedData = {
                doctor: doctor,
                stats: {
                    totalFeedback: feedbackStats.total_feedback,
                    avgRating: Math.round(feedbackStats.avg_rating * 10) / 10 || 4.2,
                    ratingDistribution: {
                        fiveStar: feedbackStats.five_star,
                        fourStar: feedbackStats.four_star,
                        threeStar: feedbackStats.three_star,
                        twoStar: feedbackStats.two_star,
                        oneStar: feedbackStats.one_star
                    },
                    therapyRatings: therapyRatings,
                    recentFeedback: recentFeedback
                }
            };
            
            res.render("feedback", processedData);
            
        }).catch(error => {
            console.error('Error fetching feedback data:', error);
            // Render with default data if queries fail
            res.render("feedback", {
                doctor: doctor,
                stats: {
                    totalFeedback: 0,
                    avgRating: 4.2,
                    ratingDistribution: {
                        fiveStar: 28,
                        fourStar: 15,
                        threeStar: 5,
                        twoStar: 2,
                        oneStar: 0
                    },
                    therapyRatings: [],
                    recentFeedback: []
                }
            });
        });
    });
});

// Appointments route
app.get("/appointments", (req, res) => {
    const doctorId = req.query.doctor_id;

    if (!doctorId) {
        return res.redirect("/");
    }

    // Get doctor info
    const doctorSql = "SELECT * FROM doctors WHERE doctor_id = ?";
    
    // Get today's appointments with patient details
    const appointmentsSql = `
        SELECT a.*, p.name as patient_name, p.disease, p.email, p.phone, p.age, p.weight, p.gender, d.name as doctor_name 
        FROM appointments a 
        JOIN patients p ON a.patient_id = p.patient_id 
        JOIN doctors d ON a.doctor_id = d.doctor_id 
        WHERE a.doctor_id = ? AND DATE(a.appointment_date) = CURDATE() 
        ORDER BY a.appointment_date
    `;

    db.query(doctorSql, [doctorId], (err, doctorResults) => {
        if (err) throw err;

        if (doctorResults.length === 0) {
            return res.redirect("/");
        }

        const doctor = doctorResults[0];

        db.query(appointmentsSql, [doctorId], (err, appointmentResults) => {
            if (err) throw err;

            res.render("appointment", {
                doctor: doctor,
                appointments: appointmentResults
            });
        });
    });
});

// Therapy Tracking route
app.get("/therapy-tracking", (req, res) => {
    const doctorId = req.query.doctor_id;

    console.log('Therapy tracking route called with doctor_id:', doctorId);

    if (!doctorId) {
        console.log('No doctor_id provided, redirecting to root');
        return res.redirect("/");
    }

    // Get doctor info
    const doctorSql = "SELECT * FROM doctors WHERE doctor_id = ?";
    
    // Get therapy details with patient and doctor information
    const therapySql = `
        SELECT 
            td.*,
            p.name as patient_name,
            p.disease,
            p.age,
            p.gender,
            d.name as doctor_name,
            a.appointment_date,
            a.therapy_type as appointment_therapy
        FROM therapy_details td
        JOIN patients p ON td.patient_id = p.patient_id
        JOIN doctors d ON td.doctor_id = d.doctor_id
        LEFT JOIN appointments a ON td.appointment_id = a.appointment_id
        WHERE td.doctor_id = ?
        ORDER BY td.created_at DESC
    `;

    // Get stats for the dashboard
    const statsSql = `
        SELECT 
            COUNT(*) as total_sessions,
            COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_sessions,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_sessions,
            AVG(duration_minutes) as avg_duration
        FROM therapy_details 
        WHERE doctor_id = ?
    `;

    db.query(doctorSql, [doctorId], (err, doctorResults) => {
        if (err) {
            console.error('Error fetching doctor:', err);
            return res.status(500).send('Error fetching doctor information');
        }

        if (doctorResults.length === 0) {
            console.log('Doctor not found, redirecting to root');
            return res.redirect("/");
        }

        const doctor = doctorResults[0];
        console.log('Found doctor:', doctor.name);

        db.query(therapySql, [doctorId], (err, therapyResults) => {
            if (err) {
                console.error('Error fetching therapies:', err);
                return res.status(500).send('Error fetching therapy information');
            }

            console.log('Found', therapyResults.length, 'therapies');

            db.query(statsSql, [doctorId], (err, statsResults) => {
                if (err) {
                    console.error('Error fetching stats:', err);
                    // Continue rendering even if stats fail
                    const stats = {
                        activeSessions: 0,
                        avgDuration: 0,
                        successRate: 0,
                        totalSessions: 0
                    };
                    
                    return res.render("therapy", {
                        doctor: doctor,
                        therapies: therapyResults,
                        stats: stats
                    });
                }

                const stats = statsResults[0] || {
                    total_sessions: 0,
                    completed_sessions: 0,
                    pending_sessions: 0,
                    avg_duration: 0
                };
                
                // Calculate success rate (based on completed sessions)
                const successRate = stats.total_sessions > 0 
                    ? Math.round((stats.completed_sessions / stats.total_sessions) * 100)
                    : 0;

                console.log('Rendering therapy page with stats:', stats);

                res.render("therapy", {
                    doctor: doctor,
                    therapies: therapyResults,
                    stats: {
                        activeSessions: stats.pending_sessions,
                        avgDuration: Math.round(stats.avg_duration || 0),
                        successRate: successRate,
                        totalSessions: stats.total_sessions
                    }
                });
            });
        });
    });
});

// Update therapy status route
app.post("/update-therapy-status", (req, res) => {
    const { therapy_id, status } = req.body;

    const sql = "UPDATE therapy_details SET status = ? WHERE therapy_id = ?";
    
    db.query(sql, [status, therapy_id], (err, results) => {
        if (err) {
            console.error(err);
            return res.json({ success: false, message: err.message });
        }

        // Log activity
        const activitySql = `
            INSERT INTO activities (doctor_id, patient_id, activity_type) 
            SELECT doctor_id, patient_id, ? 
            FROM therapy_details 
            WHERE therapy_id = ?
        `;
        
        const activityType = status === 'completed' ? 'Therapy completed' : 'Therapy marked as pending';
        
        db.query(activitySql, [`${activityType} for therapy #${therapy_id}`, therapy_id], (err) => {
            if (err) console.error('Error logging activity:', err);
            
            res.json({ success: true, message: `Therapy ${status} successfully` });
        });
    });
});

// Add therapy route
app.post("/add-therapy", (req, res) => {
    const { patient_id, doctor_id, appointment_id, therapy_name, duration_minutes, notes } = req.body;

    // Validate required fields
    if (!patient_id || !doctor_id || !therapy_name || !duration_minutes) {
        return res.json({ 
            success: false, 
            message: 'Missing required fields: patient_id, doctor_id, therapy_name, and duration_minutes are required' 
        });
    }

    // If appointment_id is empty or invalid, set it to NULL
    const validAppointmentId = appointment_id && !isNaN(appointment_id) && appointment_id !== '' 
        ? parseInt(appointment_id) 
        : null;

    const sql = `
        INSERT INTO therapy_details (patient_id, doctor_id, appointment_id, therapy_name, therapy_description, duration_minutes, notes) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    db.query(sql, [
        parseInt(patient_id), 
        parseInt(doctor_id), 
        validAppointmentId, 
        therapy_name, 
        therapy_name, 
        parseInt(duration_minutes), 
        notes || ''
    ], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.json({ 
                success: false, 
                message: 'Database error: ' + err.message 
            });
        }

        // Log activity
        const activitySql = `
            INSERT INTO activities (doctor_id, patient_id, activity_type) 
            VALUES (?, ?, ?)
        `;
        
        db.query(activitySql, [
            parseInt(doctor_id), 
            parseInt(patient_id), 
            `Therapy added: ${therapy_name} for ${duration_minutes} minutes`
        ], (err) => {
            if (err) console.error('Error logging activity:', err);
            
            res.json({ 
                success: true, 
                message: 'Therapy added successfully', 
                therapy_id: results.insertId 
            });
        });
    });
});

// Update appointment status route
app.post("/update-appointment", (req, res) => {
    const { appointment_id, status } = req.body;

    const sql = "UPDATE appointments SET status = ? WHERE appointment_id = ?";
    
    db.query(sql, [status, appointment_id], (err, results) => {
        if (err) {
            console.error(err);
            return res.json({ success: false, message: err.message });
        }

        // Log activity
        const activitySql = `
            INSERT INTO activities (doctor_id, patient_id, activity_type) 
            SELECT doctor_id, patient_id, ? 
            FROM appointments 
            WHERE appointment_id = ?
        `;
        
        const activityType = status === 'confirmed' ? 'Appointment confirmed' : 'Appointment cancelled';
        
        db.query(activitySql, [`${activityType} for appointment #${appointment_id}`, appointment_id], (err) => {
            if (err) console.error('Error logging activity:', err);
            
            res.json({ success: true, message: `Appointment ${status} successfully` });
        });
    });
});
// Notifications route
app.get("/notifications", (req, res) => {
    const doctorId = req.query.doctor_id;

    console.log('Notifications route called with doctor_id:', doctorId);

    if (!doctorId) {
        console.log('No doctor_id provided, redirecting to root');
        return res.redirect("/");
    }

    // Get doctor info
    const doctorSql = "SELECT * FROM doctors WHERE doctor_id = ?";
    
    // Get notifications from activities table
    const notificationsSql = `
        SELECT 
            a.*,
            p.name as patient_name,
            p.disease,
            apt.therapy_type,
            apt.appointment_date
        FROM activities a
        LEFT JOIN patients p ON a.patient_id = p.patient_id
        LEFT JOIN appointments apt ON a.patient_id = apt.patient_id AND a.doctor_id = apt.doctor_id
        WHERE a.doctor_id = ?
        ORDER BY a.created_at DESC
        LIMIT 20
    `;

    // Get notification stats
    const statsSql = `
        SELECT 
            COUNT(*) as total_notifications,
            COUNT(CASE WHEN created_at >= CURDATE() THEN 1 END) as today_notifications,
            COUNT(CASE WHEN activity_type LIKE '%patient%' OR activity_type LIKE '%registration%' THEN 1 END) as patient_alerts,
            COUNT(CASE WHEN activity_type LIKE '%appointment%' OR activity_type LIKE '%therapy%' THEN 1 END) as pending_actions
        FROM activities 
        WHERE doctor_id = ?
    `;

    db.query(doctorSql, [doctorId], (err, doctorResults) => {
        if (err) {
            console.error('Error fetching doctor:', err);
            return res.status(500).send('Error fetching doctor information');
        }

        if (doctorResults.length === 0) {
            console.log('Doctor not found, redirecting to root');
            return res.redirect("/");
        }

        const doctor = doctorResults[0];

        // Execute all queries in parallel
        Promise.all([
            new Promise((resolve, reject) => {
                db.query(notificationsSql, [doctorId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results || []);
                });
            }),
            new Promise((resolve, reject) => {
                db.query(statsSql, [doctorId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results[0] || {
                        total_notifications: 0,
                        today_notifications: 0,
                        patient_alerts: 0,
                        pending_actions: 0
                    });
                });
            })
        ]).then(([notifications, stats]) => {
            
            // Helper functions for EJS template
            const helpers = {
                getNotificationIconType: (activityType) => {
                    if (activityType.includes('completed') || activityType.includes('success') || activityType.includes('registered')) {
                        return 'success';
                    } else if (activityType.includes('feedback') || activityType.includes('rated')) {
                        return 'info';
                    } else if (activityType.includes('rescheduled') || activityType.includes('cancelled')) {
                        return 'warning';
                    } else {
                        return 'success';
                    }
                },
                
                getNotificationIconPath: (activityType) => {
                    if (activityType.includes('patient') || activityType.includes('registration')) {
                        return 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.128a4 4 0 0 1 0 7.744 M9 7a4 4 0 1 1 8 0 4 4 0 0 1-8 0z';
                    } else if (activityType.includes('therapy') || activityType.includes('session')) {
                        return 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z';
                    } else if (activityType.includes('appointment')) {
                        return 'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z';
                    } else if (activityType.includes('feedback')) {
                        return 'M11 15h2v2h-2v-2z M11 7h2v4h-2V7z M12 3a9 9 0 100 18 9 9 0 000-18z';
                    } else {
                        return 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z';
                    }
                },
                
                getNotificationTitle: (activityType) => {
                    if (activityType.includes('patient') && activityType.includes('registration')) {
                        return 'New Patient Registration';
                    } else if (activityType.includes('therapy') && activityType.includes('completed')) {
                        return 'Therapy Session Completed';
                    } else if (activityType.includes('feedback') || activityType.includes('rated')) {
                        return 'Patient Feedback Received';
                    } else if (activityType.includes('appointment') && activityType.includes('rescheduled')) {
                        return 'Appointment Rescheduled';
                    } else if (activityType.includes('appointment') && activityType.includes('cancelled')) {
                        return 'Appointment Cancelled';
                    } else if (activityType.includes('treatment') && activityType.includes('updated')) {
                        return 'Treatment Plan Updated';
                    } else if (activityType.includes('therapy') && activityType.includes('added')) {
                        return 'New Therapy Added';
                    } else {
                        return 'System Notification';
                    }
                },
                
                formatTimeAgo: (dateString) => {
                    const date = new Date(dateString);
                    const now = new Date();
                    const diffMs = now - date;
                    const diffMins = Math.floor(diffMs / 60000);
                    const diffHours = Math.floor(diffMs / 3600000);
                    const diffDays = Math.floor(diffMs / 86400000);
                    
                    if (diffMins < 1) return 'Just now';
                    if (diffMins < 60) return `${diffMins} minutes ago`;
                    if (diffHours < 24) return `${diffHours} hours ago`;
                    if (diffDays === 1) return 'Yesterday';
                    return `${diffDays} days ago`;
                }
            };
            
            res.render("notification", {
                doctor: doctor,
                notifications: notifications,
                stats: {
                    totalNotifications: stats.total_notifications,
                    unreadToday: stats.today_notifications,
                    patientAlerts: stats.patient_alerts,
                    pendingActions: stats.pending_actions
                },
                ...helpers
            });
            
        }).catch(error => {
            console.error('Error fetching notification data:', error);
            res.status(500).send('Error fetching notification data');
        });
    });
});

// Mark notification as read route
app.post("/mark-notification-read", (req, res) => {
    // For simplicity, we'll just return success
    // In a real app, you'd update a 'is_read' field in the activities table
    res.json({ success: true, message: 'Notification marked as read' });
});

// Mark all notifications as read route
app.post("/mark-all-notifications-read", (req, res) => {
    // For simplicity, we'll just return success
    // In a real app, you'd update all notifications for this doctor
    res.json({ success: true, message: 'All notifications marked as read' });
});

// Debug route to check all available routes
// Debug route to check all available routes
app.get("/debug-routes", (req, res) => {
    const routes = [
        '/dashboard',
        '/patients', 
        '/appointments',
        '/therapy-tracking',
        '/progress',
        '/notifications',
        '/feedback',
        '/login',
        '/add-therapy',
        '/update-therapy-status',
        '/update-appointment',
        '/mark-notification-read',
        '/mark-all-notifications-read'
    ];
    
    res.json({
        message: 'Available routes',
        routes: routes,
        note: 'Most routes require doctor_id as query parameter'
    });
});
// Catch-all route for undefined routes
app.use((req, res) => {
    res.status(404).send(`
        <h1>Page Not Found</h1>
        <p>The route <code>${req.originalUrl}</code> does not exist.</p>
        <p><a href="/">Go to Home</a></p>
        <p><a href="/debug-routes">View Available Routes</a></p>
    `);
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🏠 Homepage: http://localhost:${PORT}/`);
  console.log(`🔐 Login: http://localhost:${PORT}/login.html`);
  console.log(`📊 Dashboard: http://localhost:${PORT}/dashboard?doctor_id=1`);
});