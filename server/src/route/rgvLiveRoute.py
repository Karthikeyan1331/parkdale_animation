from flask import Blueprint, request
from ..controller.rgvLiveDataController import (start_rgv_live_data, 
                                                start_pallet_station_live_data,
                                                start_live_alarm_data,
                                                history_alarm_data, 
                                                start_robo_live_data,
                                                start_tt_live_data,
                                                start_stacker_live_data,
                                                start_accumulator_live_data,
                                                start_ycp_live_data)

rgv_live_route = Blueprint('rgv_live_route', __name__)

@rgv_live_route.route('/connect-with-rgv1', methods=['GET'])
def start_rgv_live_data_route():
    return start_rgv_live_data()

@rgv_live_route.route('/connect-with-robo', methods=['GET'])
def start_robo_live_data_route():
    return start_robo_live_data()

@rgv_live_route.route('/connect-with-pallet-station', methods=['GET'])
def start_pallet_station_live_data_route():
    return start_pallet_station_live_data()

@rgv_live_route.route('/connect-with-live-alarm-data', methods=['GET'])
def start_live_alarm_data_route():
    return start_live_alarm_data()

@rgv_live_route.route('/history-alarm-data', methods=['GET'])
def history_alarm_data_route():
    return history_alarm_data()

@rgv_live_route.route('/connect-with-turn-table', methods=['GET'])
def start_tt_live_data_route():
    return start_tt_live_data()

@rgv_live_route.route('/connect-with-stacker', methods=['GET'])
def start_stacker_live_data_route():
    return start_stacker_live_data()

@rgv_live_route.route('/connect-with-accumulator', methods=['GET'])
def start_accumulator_live_data_route():
    return start_accumulator_live_data()

@rgv_live_route.route('/connect-with-ycp', methods=['GET'])
def start_ycp_live_data_route():
    return start_ycp_live_data()