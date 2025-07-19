from flask import Blueprint, request
from ..controller.userCredenControl import (
    user_creden_control_fun,
    get_employee_data,
    get_user_by_id,
    add_user,
    edit_user,
    delete_user,
    authorized_user
)
# Create a Blueprint for the user routes
user_route = Blueprint('user_route', __name__)
# Define the middleware logic to apply `status` selectively
# @user_route.before_request
# def apply_status_middleware():
#     # Skip applying the `status` middleware for the `/userCreden` route
#     if request.endpoint == 'user_route.user_creden_control_fun':
#         return
#     return status()

# Define the routes

# Route for handling POST request to /api/userCreden
user_route.route('/userCreden', methods=['POST'])(user_creden_control_fun)

# Route for getting all employee data
user_route.route('/getUsersData', methods=['GET'])(get_employee_data)

# Route for getting a user by ID
user_route.route('/getUser/<int:id>', methods=['GET'])(get_user_by_id)

# Route for adding a new user
user_route.route('/addUser', methods=['POST'])(add_user)

# Route for editing an existing user
user_route.route('/editUser/<int:id>', methods=['PUT'])(edit_user)

# Route for deleting a user (changing status to 0)
user_route.route('/deleteUser/<int:id>', methods=['DELETE'])(delete_user)

# Route for authorizing a user
user_route.route('/auth', methods=['GET'])(authorized_user)