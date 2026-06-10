#!/bin/bash
HOST=http://192.168.1.12:8082
ROBOT_TOKEN=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2JvdElkIjoiNjUzN2JmZWJiODk0MjIzZGJmNjc2YjRmIiwic2VyaWFsTnVtYmVyIjoiMzMzLTMzMy0zMzMiLCJpYXQiOjE3MjI0MzYxNTJ9.3bXkh8BWzor1mG0p77cDBheSVOMDNuh2n_3-PRtR8x4

curl -i -X PATCH ${HOST}/api/v1/robots/mapfile \
-H "content-type: application/x-xz" -H "Authorization: Bearer ${ROBOT_TOKEN}" \
-A "curl" --data-binary "@rtabmap.tar.xz"

curl -i -X PATCH ${HOST}/api/v1/robots/updateWaypoints \
-H "content-type: application/json" -H "Authorization: Bearer ${ROBOT_TOKEN}" \
-A "curl" --data "@waypoints.json"


