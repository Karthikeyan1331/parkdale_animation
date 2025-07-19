import React, { useState } from 'react';
import { ToastContainer } from 'react-toastify';
import { Formik, Form, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { TextField, Button, IconButton, InputAdornment } from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import './style.css'; // Ensure the stylesheet includes logo styling
import { NotIcon } from './SvgIcon';
import { LoginAPI } from './LoginAPI';
import { useNavigate } from 'react-router-dom';
const Login = ({ credential, isDarkMode }) => {
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();
    // Function to toggle password visibility
    const handleClickShowPassword = () => setShowPassword(!showPassword);

    // Function to prevent default mouse down behavior
    const handleMouseDownPassword = (event) => event.preventDefault()
    const validationSchema = Yup.object({
        username: Yup.string()
            .required('Username is required')
            .min(4, 'Username must be at least 4 characters'),
        password: Yup.string()
            .required('Password is required')
    });

    const handleSubmit = async (values, { setSubmitting }) => {

        try {
            const response = await LoginAPI(values);
            // Check response status or return value from LoginAPI
            if (response) {
                localStorage.setItem("MaintenanceToken", response.data.token)
                localStorage.setItem("username", response.data.user.username);
                localStorage.setItem("usertype", response.data.user.usertype);
                setTimeout(() => {
                    navigate("/total-layout")
                    window.location.reload(); // Reload the page after 2 seconds
                }, 500);
            }
        } catch (error) {
            console.error('Login error:', error);
        } finally {
            setSubmitting(false); // Reset submitting state
        }
    };

    return (
        <div className={`${isDarkMode ? 'login-background-dark' : 'login-background-light'} LoginbackgroundColor`}>
            <ToastContainer />
            <div className="login-background">

                <div className={`login-shape ${isDarkMode?"bg-white":""}`}></div>
                <div className="login-shape"></div>
                <Formik
                    initialValues={{
                        username: credential?.username || '',
                        password: credential?.password || '',
                    }}
                    validationSchema={validationSchema}
                    enableReinitialize
                    onSubmit={handleSubmit}
                >
                    {({ values, errors, touched, handleChange, handleBlur }) => (

                        <Form className="login-form">
                            <div className='absolute translate-x-[380px] translate-y-[-215px]'><NotIcon className="w-[30px] " /></div>
                            <div className='absolute translate-x-[333px] translate-y-[-185px]'><NotIcon className="w-[60px] " /></div>
                            {/* Add the Logo */}
                            <img src="/sieger-logo.png" alt="Sieger Logo" className="login-logo" />

                            {/* Username Field */}
                            <TextField
                                fullWidth
                                label="Username"
                                name="username"
                                value={values.username}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={touched.username && Boolean(errors.username)}
                                helperText={touched.username && errors.username}
                                margin="normal"
                            />

                            <TextField
                                fullWidth
                                label="Password"
                                type={showPassword ? 'text' : 'password'} // Toggle between text and password types
                                name="password"
                                value={values.password}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={touched.password && Boolean(errors.password)}
                                helperText={touched.password && errors.password}
                                margin="normal"
                                InputProps={{
                                    // Adding the toggle icon using InputAdornment
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                aria-label="toggle password visibility"
                                                onClick={handleClickShowPassword}
                                                onMouseDown={handleMouseDownPassword}
                                                edge="end"
                                            >
                                                {showPassword ? <VisibilityOff /> : <Visibility />}
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                }}
                            />
                            <Button
                                type="submit"
                                variant="contained"
                                color="primary"
                                fullWidth
                                sx={{
                                    marginTop: '50px',
                                    padding: '15px 0',
                                    fontSize: '18px',
                                    fontWeight: 600,
                                    backgroundColor: '#b00404', /* Red for the button */
                                    color: '#ffffff' /* White text on the button */
                                }}
                            >
                                Log In
                            </Button>
                        </Form>
                    )}
                </Formik>
            </div>
        </div>
    );
};

export default Login;
